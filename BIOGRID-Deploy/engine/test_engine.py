"""Regression and boundary tests. Run from this directory with unittest."""
import csv
from dataclasses import replace
import json
from math import isclose
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from biogrid import Case, adaptive, compare, evaluate, reconstruct, run

ROOT = Path(__file__).parent


class ResearchEngineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / "inputs.json").read_text())
        cls.case, cls.history, cls.audit = reconstruct(cls.data)

    def test_table_reconciliation(self):
        self.assertEqual(self.audit["bau"]["net_kwh_year"], 7_936_260)
        self.assertEqual(self.audit["sufficient"]["net_kwh_year"], 12_072_084)
        self.assertEqual(self.audit["sufficient"]["table8_less_annual_gross_kwh"], 4)
        self.assertEqual([r["gap_kwh"] for r in self.history], [2_724_059, 5_540_816, 993_910])
        self.assertEqual({r["unreconciled_cashflow_rp"] for r in self.history}, {-900_000_000})

    def test_four_benchmarks(self):
        results = compare(self.case)
        self.assertEqual(results["A"]["purchase_m3"], 0)
        self.assertEqual(results["B"]["purchase_m3"], 62_388)
        self.assertEqual(round(results["C"]["purchase_m3"]), 38_854)
        self.assertEqual(results["C"], results["D"])
        self.assertEqual(round(self.audit["table3_net"]["cost_difference_rp"], -3), 657_114_000)

    def test_flip_and_tie(self):
        boundary = self.case.marginal_boundary
        for price, expected in ((boundary - 0.01, self.case.target_volume),
                                (boundary, self.case.target_volume),
                                (boundary + 0.01, self.case.reference_m3)):
            with self.subTest(price=price):
                actual = adaptive(replace(self.case, surplus_value_rp_kwh=price))["purchase_m3"]
                self.assertAlmostEqual(actual, expected)

    def test_separate_surplus_value_and_sale_cap(self):
        trial = replace(self.case, sale_cap_kwh=self.case.target_kwh, surplus_value_rp_kwh=1575)
        results = compare(trial)
        self.assertEqual(results["B"]["increment_surplus_kwh"], 0)
        self.assertAlmostEqual(results["B"]["unused_energy_equivalent_kwh"], 1_560_084)
        self.assertAlmostEqual(results["D"]["purchase_m3"], trial.target_volume)

    def test_machine_is_different_from_grid(self):
        trial = replace(self.case, machine_cap_kwh=0, sale_cap_kwh=20_000_000)
        result = compare(trial)["D"]
        self.assertEqual(result["purchase_m3"], 0)
        self.assertEqual(result["gap_kwh"], trial.target_kwh)

    def test_fixed_is_infeasible_with_smaller_supply_or_process_cap(self):
        for trial in (replace(self.case, supply_cap_m3=20_000), replace(self.case, admissible_m3=20_000)):
            with self.subTest(trial=trial):
                results = compare(trial)
                self.assertEqual(results["B"]["status"], "infeasible_material")
                self.assertIsNone(results["B"]["sale_kwh"])
                self.assertEqual(results["C"]["status"], "target_unmet")
                self.assertEqual(results["D"]["purchase_m3"], 20_000)

    def test_adaptive_can_exceed_benchmark(self):
        trial = replace(self.case, supply_cap_m3=80_000, surplus_value_rp_kwh=1575)
        self.assertEqual(compare(trial)["B"]["purchase_m3"], 62_388)
        self.assertEqual(compare(trial)["D"]["purchase_m3"], 80_000)

    def test_donor_opportunity_can_stop_purchase(self):
        trial = replace(self.case, donor_opportunity_rp_m3=3*self.case.cost_rp_m3)
        self.assertEqual(compare(trial)["D"]["purchase_m3"], 0)
        self.assertGreater(compare(trial)["D"]["gap_kwh"], 0)

    def test_historical_replay_does_not_hide_deficit(self):
        trial = replace(self.case, base_kwh=4_971_184)
        result = compare(trial)["D"]
        self.assertAlmostEqual(result["gap_kwh"], 1_404_992)
        self.assertEqual(result["status"], "target_unmet")

    def test_input_errors_and_degenerate_cases(self):
        for key, value in (("sale_cap_kwh", -1), ("supply_cap_m3", float("nan")),
                           ("yield_kwh_m3", float("inf")), ("donor_opportunity_rp_m3", -1e6)):
            with self.assertRaises(ValueError):
                replace(self.case, **{key: value})
        empty = replace(self.case, yield_kwh_m3=0)
        self.assertIsNone(empty.marginal_boundary)
        self.assertEqual(adaptive(empty)["purchase_m3"], 0)
        self.assertEqual(adaptive(replace(self.case, target_kwh=0))["purchase_m3"], 0)

    def test_full_reproduction_and_nonnegative_stress(self):
        with TemporaryDirectory() as temp:
            output = Path(temp)
            run(self.data, output, True)
            with (output / "stress.csv").open() as handle:
                rows = list(csv.DictReader(handle))
            self.assertEqual(len(rows), 19_200)
            for row in rows:
                self.assertGreaterEqual(float(row["gap_kwh"]), 0)
                if float(row["sale_cap_as_target"]) == 0:
                    self.assertEqual(float(row["purchase_m3"]), 0)
                self.assertTrue(isclose(
                    float(row["sale_kwh"]) + float(row["gap_kwh"]),
                    max(float(row["sale_kwh"]), self.case.target_kwh),
                ))


if __name__ == "__main__":
    unittest.main()
