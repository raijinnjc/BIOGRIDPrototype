"""Publication-style figures. Historical observations are labelled separately."""
from dataclasses import replace

from biogrid import target_based
import matplotlib
matplotlib.use("Agg")

import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
from matplotlib.patches import Patch
from matplotlib.ticker import FuncFormatter

GREEN = "#156855"
INK = "#172a25"
MUTED = "#536660"
SAND = "#f2dbb5"
TEAL = "#b6dfd1"
GREY = "#dce6e3"
RUST = "#8f402d"


def axis(title, note):
    fig, ax = plt.subplots(figsize=(8.7, 4.8), layout="constrained")
    fig.suptitle(title, x=0.02, ha="left", fontsize=16, fontweight="bold", color=INK)
    ax.set_title(note, loc="left", fontsize=9, color=MUTED, pad=13)
    ax.spines[["top", "right"]].set_visible(False)
    ax.spines[["bottom", "left"]].set_color(GREY)
    ax.grid(axis="y", color=GREY, linewidth=0.8)
    ax.set_axisbelow(True)
    return fig, ax


def save(fig, output, name):
    fig.savefig(output / name, dpi=180, facecolor="white")
    plt.close(fig)


def local_number(value, places=2):
    return f"{value:.{places}f}".replace(".", ",")


def target_line(ax, value, label):
    ax.axhline(value, linestyle="--", linewidth=1.25, color=RUST, label=label)


def render(case, history, scenarios, output):
    decimals = FuncFormatter(lambda value, _: local_number(value, 1))
    target = case.target_kwh / 1e6

    fig, ax = axis("Penjualan listrik Bangka berada di bawah target",
                   "Data historis 2018–2020 yang dilaporkan · Sodri & Septriana (2022), tabel 5")
    sales = [row["sales_kwh"] / 1e6 for row in history]
    bars = ax.bar([row["label"] for row in history], sales, width=0.48, color=GREEN)
    ax.bar_label(bars, labels=[local_number(v, 2) for v in sales], padding=4, color=INK)
    target_line(ax, target, f"Target historis {local_number(target, 3)} GWh")
    ax.set(ylim=(0, 12.1), ylabel="Penjualan listrik (GWh/tahun)")
    ax.legend(frameon=False, loc="upper right")
    save(fig, output, "01-defisit-historis.png")

    fig, ax = axis("Empat strategi pada basis listrik neto yang sama",
                   "Simulasi tahunan · angka pada batang menunjukkan POME tambahan (ribu m³/tahun)")
    zero = [row for row in scenarios if not row["p2_rp_kwh"]]
    high = [row for row in scenarios if row["p2_rp_kwh"]]
    xs = range(len(zero))
    for rows, offset, color, label in ((zero, -0.17, GREEN, "Surplus Rp0/kWh"),
                                      (high, 0.17, "#75a995", "Surplus Rp1.575/kWh · hipotetis")):
        bars = ax.bar([x + offset for x in xs], [(row["sale_kwh"] or 0) / 1e6 for row in rows],
                      width=0.33, color=color, label=label)
        volumes = [local_number(row["purchase_m3"] / 1000, 1) if row["purchase_m3"] is not None else "Infeasible" for row in rows]
        ax.bar_label(bars, labels=volumes, padding=3, fontsize=8)
    target_line(ax, target, "Target historis")
    ax.set_xticks(list(xs), ["A · Basis", "B · Tetap", "C · Target", "D · Adaptif"])
    ax.set(ylim=(0, 14), ylabel="Listrik neto dalam batas penyaluran (GWh/tahun)")
    fig.legend(*ax.get_legend_handles_labels(), frameon=False, loc="outside lower center", ncols=3, fontsize=8)
    save(fig, output, "02-empat-skenario.png")

    factors = [0.4 + index * 0.01 for index in range(101)]
    fig, ax = axis("Umpan bernilai energi rendah membutuhkan lebih banyak volume",
                   "Simulasi kebutuhan untuk mencapai target · faktor mutu bukan hasil pengukuran Bangka")
    for base, color, label in ((case.base_kwh, GREEN, "Garis dasar model neto"),
                               (min(row["sales_kwh"] for row in history), RUST, "Tahun penjualan terendah")):
        desired = [replace(case, base_kwh=base, yield_kwh_m3=case.yield_kwh_m3 * rho).target_volume / 1000 for rho in factors]
        ax.plot(factors, desired, color=color, linewidth=2, label=label)
    target_line(ax, case.reference_m3 / 1000, "Volume pembanding artikel")
    ax.set(xlabel="Faktor rendemen relatif terhadap acuan Bangka", ylabel="Kebutuhan POME tambahan (ribu m³/tahun)")
    ax.xaxis.set_major_formatter(decimals)
    ax.legend(frameon=False)
    save(fig, output, "03-mutu-dan-volume.png")

    fig, ax = axis("Nilai listrik menentukan ambang biaya pembelian",
                   "Simulasi ambang biaya gabungan sebelum biaya tetap · di atas garis, pembelian tidak impas")
    prices = range(0, 1601, 20)
    for rho, color in ((0.5, RUST), (1, GREEN), (1.25, "#376f91")):
        ax.plot(prices, [replace(case, yield_kwh_m3=case.yield_kwh_m3 * rho).affordable_cost(p) / 1000 for p in prices],
                linewidth=2, color=color, label=f"Faktor mutu {local_number(rho, 2)}")
    target_line(ax, case.cost_rp_m3 / 1000, "Proksi biaya dari tabel 8")
    ax.set(xlabel="Nilai marginal listrik (Rp/kWh)", ylabel="Ambang biaya gabungan (ribu Rp/m³)")
    ax.legend(frameon=False, fontsize=8)
    save(fig, output, "04-biaya-dan-nilai-marginal.png")

    fig, ax = axis("Batas keputusan untuk volume di atas kebutuhan target",
                   "Simulasi: mutu acuan, batas material 62.388 m³, asumsi seluruh surplus berpeluang dipakai")
    ymax = case.target_value_rp_kwh
    xmax = case.yield_kwh_m3 * ymax / 1000 * 1.15
    costs = [xmax * i / 300 for i in range(301)]
    break_even = [replace(case, cost_rp_m3=1000 * c).marginal_boundary for c in costs]
    ax.fill_between(costs, 0, break_even, color=SAND, alpha=0.75)
    ax.fill_between(costs, break_even, ymax, where=[v <= ymax for v in break_even], color=TEAL)
    ax.axvspan(case.yield_kwh_m3 * ymax / 1000, xmax, color=GREY)
    ax.plot(costs, break_even, color=INK, linewidth=1.4)
    ax.scatter([case.cost_rp_m3 / 1000], [case.marginal_boundary],
               zorder=5, color=RUST)
    ax.annotate(f"Acuan Rp{case.marginal_boundary:.0f}/kWh", (case.cost_rp_m3 / 1000, case.marginal_boundary),
                textcoords="offset points", xytext=(14, -7), fontsize=9)
    ax.set(xlim=(0, xmax), ylim=(0, ymax), xlabel="Biaya gabungan (ribu Rp/m³)",
           ylabel="Nilai listrik di atas target (Rp/kWh)")
    ax.legend(handles=[Patch(color=TEAL, label="Beli sampai batas layak"),
                       Patch(color=SAND, label="Beli sampai target"),
                       Patch(color=GREY, label="Tidak beli")], frameon=False, loc="upper left")
    save(fig, output, "05-batas-keputusan.png")

    fig, ax = axis("Target dapat gagal meski volume tambahan dimaksimalkan",
                   "Stress test · baseline penjualan terendah, volume pembanding, nilai surplus Rp0")
    quality = [0.5, 0.75, 1, 1.25]
    energy_caps = [0, 0.80, 0.95, 1, 1.2]
    base = min(row["sales_kwh"] for row in history)
    gaps = [[target_based(replace(case, base_kwh=base, sale_cap_kwh=case.target_kwh * cap,
             yield_kwh_m3=case.yield_kwh_m3 * rho))["gap_kwh"] / 1e6
             for rho in quality] for cap in energy_caps]
    image = ax.imshow(gaps, aspect="auto",
                      cmap=ListedColormap(["#edf6f0", "#bedfce", "#f3deb4", "#e5ad88", "#9c4a39"]),
                      vmin=0, vmax=target)
    for i, row in enumerate(gaps):
        for j, gap in enumerate(row):
            ax.text(j, i, local_number(gap, 2), ha="center", va="center",
                    color="white" if gap > 9 else INK, fontweight="bold")
    ax.grid(False)
    ax.set_xticks(range(len(quality)), [local_number(v, 2) for v in quality])
    ax.set_yticks(range(len(energy_caps)), [f"{v:.0%}" for v in energy_caps])
    ax.set(xlabel="Faktor rendemen", ylabel="Batas mesin/jaringan (% target)")
    fig.colorbar(image, ax=ax, shrink=0.75, label="Defisit tersisa (GWh/tahun)")
    save(fig, output, "06-kegagalan-target.png")
