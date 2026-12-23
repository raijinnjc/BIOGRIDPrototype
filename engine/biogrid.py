"""Reproduce the Bangka audit and one-route BIOGRID screening model.

Usage: python3 biogrid.py [--no-plots]. Figures require matplotlib.
No donor, site constraints or temporal operating series are inferred.
"""
from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass, replace
from itertools import product
import json
from math import isclose, isfinite
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parent
EPS = 1e-7


@dataclass(frozen=True)
class Case:
    base_kwh: float
    target_kwh: float
    reference_m3: float
    yield_kwh_m3: float
    cost_rp_m3: float
    target_value_rp_kwh: float
    surplus_value_rp_kwh: float = 0
    donor_opportunity_rp_m3: float = 0
    admissible_m3: float = float("inf")
    sale_cap_kwh: float = float("inf")
    supply_cap_m3: float | None = None
    machine_cap_kwh: float = float("inf")

    def __post_init__(self):
        inputs = (self.base_kwh, self.target_kwh, self.reference_m3, self.yield_kwh_m3,
                  self.cost_rp_m3, self.target_value_rp_kwh, self.surplus_value_rp_kwh)
        if not all(isfinite(value) and value >= 0 for value in inputs):
            raise ValueError("Use finite nonnegative kWh, m3, yield and prices.")
        if not isfinite(self.donor_opportunity_rp_m3):
            raise ValueError("Donor opportunity cost must be finite.")
        if not all(cap >= 0 for cap in (self.admissible_m3, self.sale_cap_kwh,
                                        self.machine_cap_kwh, self.available_supply)):
            raise ValueError("Capacity cannot be negative or NaN.")
        if self.cost_rp_m3 + self.donor_opportunity_rp_m3 < 0:
            raise ValueError("The one-route model assumes nonnegative joint unit cost.")

    @property
    def available_supply(self):
        # The source benchmark remains the default scenario envelope, not a technical cap.
        return self.reference_m3 if self.supply_cap_m3 is None else self.supply_cap_m3

    @property
    def material_cap(self):
        return min(self.available_supply, self.admissible_m3)

    @property
    def delivery_cap(self):
        return min(self.sale_cap_kwh, self.machine_cap_kwh)

    @property
    def effective_base(self):
        return min(self.base_kwh, self.delivery_cap)

    @property
    def joint_unit_cost(self):
        return self.cost_rp_m3 + self.donor_opportunity_rp_m3

    @property
    def marginal_boundary(self):
        return self.joint_unit_cost / self.yield_kwh_m3 if self.yield_kwh_m3 else None

    def affordable_cost(self, marginal_value):
        return self.yield_kwh_m3 * marginal_value

    @property
    def useful_volume_cap(self):
        if not self.yield_kwh_m3:
            return 0.0
        headroom = (self.delivery_cap - self.effective_base) / self.yield_kwh_m3
        return min(self.material_cap, headroom)

    @property
    def target_volume(self):
        gap = max(0, self.target_kwh - self.effective_base)
        if not self.yield_kwh_m3:
            return float("inf") if gap else 0.0
        return gap / self.yield_kwh_m3


def evaluate(case, volume):
    """Fixed purchases may exceed energy demand but must fit material eligibility."""
    if not 0 <= volume <= case.material_cap + EPS:
        raise ValueError("Purchase exceeds admissible external material volume.")
    potential = volume * case.yield_kwh_m3
    sales = min(case.effective_base + potential, case.delivery_cap)
    useful = sales - case.effective_base
    gap_before = max(0, case.target_kwh - case.effective_base)
    at_target = min(gap_before, useful)
    excess = useful - at_target
    joint_cost = volume * case.joint_unit_cost
    revenue = at_target * case.target_value_rp_kwh + excess * case.surplus_value_rp_kwh
    result = {
        "purchase_m3": volume, "sale_kwh": sales,
        "gap_kwh": max(0, case.target_kwh - sales),
        "increment_target_kwh": at_target, "increment_surplus_kwh": excess,
        "unused_energy_equivalent_kwh": max(0, potential - useful),
        "joint_increment_cost_rp": joint_cost, "increment_value_rp": revenue,
        "increment_net_rp": revenue - joint_cost,
    }
    assert isclose(potential, useful + result["unused_energy_equivalent_kwh"], abs_tol=EPS)
    assert isclose(useful, at_target + excess, abs_tol=EPS)
    assert isclose(sales + result["gap_kwh"], max(sales, case.target_kwh), abs_tol=EPS)
    return result


def adaptive(case):
    """Exact optimum at a breakpoint of the one-route piecewise-linear objective."""
    cap = case.useful_volume_cap
    points = (0.0, min(case.target_volume, cap), cap)
    candidates = [evaluate(case, volume) for volume in points]
    best = max(row["increment_net_rp"] for row in candidates)
    return min((row for row in candidates if row["increment_net_rp"] >= best - EPS),
               key=lambda row: row["purchase_m3"])


def target_based(case):
    return evaluate(case, min(case.target_volume, case.useful_volume_cap))


def compare(case):
    """Return four comparable projections. Historical observations live in their own table."""
    baseline = evaluate(case, 0)
    if case.reference_m3 <= case.material_cap + EPS:
        fixed = evaluate(case, case.reference_m3)
    else:
        fixed = dict.fromkeys(baseline)
    options = {"A": baseline, "B": fixed, "C": target_based(case), "D": adaptive(case)}
    result = {}
    for label, row in options.items():
        if row["purchase_m3"] is None:
            status = "infeasible_material"
        elif row["gap_kwh"] > EPS:
            status = "target_unmet"
        else:
            status = "target_met"
        result[label] = {**row, "status": status}
    return result


def write_csv(path, rows):
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def reconstruct(data):
    t3, t8 = data["table3"], data["table8"]
    annual = data["months_per_year"]
    audit = {}
    for mode in ("bau", "sufficient"):
        ref, model = t3[mode], t8[mode]
        assert ref["pome_m3_month"] * annual == model["pome_m3_year"]
        gross = ref["gross_kwh_month"] * annual
        auxiliary = ref["own_use_kwh_month"] * annual
        audit[mode] = {
            "gross_kwh_year": gross, "own_use_kwh_year": auxiliary,
            "net_kwh_year": gross - auxiliary,
            "table8_less_annual_gross_kwh": model["labelled_sales_kwh_year"] - gross,
        }
    history = []
    target = data["table5"]["target_kwh_year"]
    tariff = data["table5"]["tariff_rp_kwh"]
    for row in data["table5"]["history"]:
        history.append({**row, "gap_kwh": target - row["sales_kwh"],
                        "reported_less_calculated_revenue_rp": row["revenue_rp"] - row["sales_kwh"] * tariff,
                        "unreconciled_cashflow_rp": row["cashflow_rp"] -
                        (row["revenue_rp"] - row["opex_rp"] - row["penalty_rp"])})
    volume = t8["sufficient"]["pome_m3_year"] - t8["bau"]["pome_m3_year"]
    value = t8["sufficient"]["opex_rp_year"] - t8["bau"]["opex_rp_year"]
    gross0, gross1 = (t8[key]["labelled_sales_kwh_year"] for key in ("bau", "sufficient"))
    net0, net1 = (audit[key]["net_kwh_year"] for key in ("bau", "sufficient"))
    cap = data["scenario"]["central_grid_machine_cap_kwh"]
    if cap is None:
        cap = float("inf")
    case = Case(net0, target, volume, (net1 - net0) / volume, value / volume,
                tariff, sale_cap_kwh=cap)
    old = replace(case, base_kwh=gross0, yield_kwh_m3=(gross1 - gross0) / volume)
    for name, basis in (("table8_reproduction", old), ("table3_net", case)):
        needed = basis.target_volume
        audit[name] = {
            "yield_kwh_m3": basis.yield_kwh_m3, "volume_to_target_m3": needed,
            "less_than_reference_m3": volume - needed,
            "less_than_reference_fraction": (volume - needed) / volume,
            "variable_cost_proxy_rp_m3": basis.cost_rp_m3,
            "cost_difference_rp": (volume - needed) * basis.cost_rp_m3,
            "surplus_boundary_rp_kwh": basis.marginal_boundary,
        }
    audit["historical"] = {
        "mean_sales_kwh": mean(row["sales_kwh"] for row in history),
        "mean_opex_rp": mean(row["opex_rp"] for row in history),
        "mean_penalty_rp": mean(row["penalty_rp"] for row in history),
        "implied_table7_sales_kwh_at_table5_tariff": data["table7"]["electricity_sales_rp_year"] / tariff,
    }
    audit["potential_power_ceiling"] = {
        "nameplate_kw": data["table7"]["nameplate_kw"],
        "ideal_gross_kwh_year_8760h": data["table7"]["nameplate_kw"] * 8760,
    }
    audit["engine_version"] = "1.1.0"
    net = audit["table3_net"]
    net["reference_m3"] = volume
    lowest = min(history, key=lambda row: row["sales_kwh"])
    replay = replace(case, base_kwh=lowest["sales_kwh"])
    net["lowest_year"] = lowest["label"]
    net["lowest_year_gap_after_reference_kwh"] = evaluate(replay, volume)["gap_kwh"]
    audit["uncredited_pome_difference_m3"] = data["table7"]["pome_generated_m3_year"] - t8["bau"]["pome_m3_year"]
    return case, history, audit


def checks(case, audit, reference):
    if reference:
        assert audit["bau"]["table8_less_annual_gross_kwh"] == 0
        assert audit["sufficient"]["table8_less_annual_gross_kwh"] == 4
        assert round(audit["table8_reproduction"]["volume_to_target_m3"]) == 30926
        assert round(case.target_volume) == 38854
        assert round(audit["table3_net"]["surplus_boundary_rp_kwh"]) == 421
        assert isclose(adaptive(case)["purchase_m3"], case.target_volume)
        assert adaptive(replace(case, surplus_value_rp_kwh=case.target_value_rp_kwh))["purchase_m3"] == case.reference_m3
        assert adaptive(replace(case, donor_opportunity_rp_m3=3 * case.cost_rp_m3))["purchase_m3"] == 0
    assert adaptive(replace(case, sale_cap_kwh=0))["purchase_m3"] == 0
    assert adaptive(replace(case, admissible_m3=0))["purchase_m3"] == 0
    assert adaptive(replace(case, yield_kwh_m3=0))["purchase_m3"] == 0
    for factor, p2, cap in product((0.5, 1, 1.25), (0, 200, 600, 1575), (0.8, 1.0, 1.2)):
        trial = replace(case, yield_kwh_m3=case.yield_kwh_m3 * factor,
                        surplus_value_rp_kwh=p2, sale_cap_kwh=case.target_kwh * cap)
        best = adaptive(trial)
        # Independent check against a dense grid of feasible decisions.
        assert best["increment_net_rp"] + EPS >= max(
            evaluate(trial, trial.useful_volume_cap * step / 1000)["increment_net_rp"]
            for step in range(1001)
        )


def run(data, output, reference):
    case, history, audit = reconstruct(data)
    checks(case, audit, reference)
    scenarios = []
    for p2 in (0, case.target_value_rp_kwh):
        test = replace(case, surplus_value_rp_kwh=p2)
        options = compare(test)
        scenarios.extend({"scenario": label, "p2_rp_kwh": p2, **row}
                         for label, row in options.items())
    inputs = data["scenario"]
    stress = []
    base_cases = [("model_neto", case.base_kwh)] + [(f"jual_{row['label']}", row["sales_kwh"]) for row in history]
    for (base_label, base), rho, p2, cost_mult, sale_cap, volume_cap, donor in product(
        base_cases, inputs["yield_factors"], inputs["surplus_values_rp_kwh"],
        inputs["cost_multipliers"], inputs["cap_fractions_of_target"],
        inputs["volume_cap_fractions_of_reference"], inputs["donor_net_opportunity_multipliers"]
    ):
        test = replace(case, base_kwh=base, yield_kwh_m3=case.yield_kwh_m3 * rho,
                       cost_rp_m3=case.cost_rp_m3 * cost_mult, surplus_value_rp_kwh=p2,
                       sale_cap_kwh=case.target_kwh * sale_cap,
                       admissible_m3=case.reference_m3 * volume_cap,
                       donor_opportunity_rp_m3=case.cost_rp_m3 * donor)
        stress.append({"base": base_label, "yield_factor": rho, "p2_rp_kwh": p2,
                       "cost_multiplier": cost_mult, "sale_cap_as_target": sale_cap,
                       "material_cap_as_reference": volume_cap, "donor_cost_multiplier": donor,
                       **adaptive(test)})
    output.mkdir(exist_ok=True)
    (output / "audit.json").write_text(json.dumps(audit, indent=2) + "\n", encoding="utf-8")
    write_csv(output / "historis.csv", history)
    write_csv(output / "skenario.csv", scenarios)
    write_csv(output / "stress.csv", stress)
    print(f"Audit dan neraca lolos, {len(scenarios)} baris skenario, {len(stress):,} baris stress.")
    return case, history, scenarios


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-plots", action="store_true", help="Skip optional matplotlib figures.")
    parser.add_argument("--input", type=Path, default=ROOT / "inputs.json")
    parser.add_argument("--output", type=Path, default=ROOT / "output")
    args = parser.parse_args()
    data = json.loads(args.input.read_text(encoding="utf-8"))
    result = run(data, args.output, args.input.resolve() == ROOT / "inputs.json")
    if not args.no_plots:
        from figures import render
        render(*result, args.output)


if __name__ == "__main__":
    main()
