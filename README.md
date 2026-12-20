# Langmuir Bounds

**Can your adsorption data actually constrain saturation capacity?** Enter a tolerance for each loading measurement. See the range of single-site Langmuir predictions that satisfy every selected reading, and which rows conflict if no curve fits.

[Open the worksheet](https://4onv.github.io/langmuir-bounds/) · [Download the offline HTML](https://github.com/4onv/langmuir-bounds/releases/latest/download/index.html) · [Synthetic CSV](synthetic.csv)

![The synthetic example at 5 bar with all eight readings selected](preview.png)

## See the extrapolation problem in 30 seconds

Open the worksheet or save `index.html` locally. No build, account, server or external dependencies. All calculations run in the browser.

1. Keep the target at **5 bar**. The eight synthetic readings constrain loading to **3.2931–3.3735 mol/kg**.
2. Select **Lowest 4 pressures**. The highest included pressure drops to 0.10 bar. Loading at 5 bar can now range from **1.1490 to 18.882 mol/kg**. Saturation capacity has **no finite upper bound**. A nearly linear response remains compatible with the selected tolerances.
3. Select **Include all**, then toggle individual rows. Click the plot or type another pressure to inspect the bounds. The plot rescales with the selection.

The synthetic example uses Q = 4 mol/kg and K = 1/bar. Values were rounded to five decimal places and assigned illustrative absolute tolerances. It represents no specific material.

## Check your measurements

Choose **Import data** and paste a spreadsheet range or open a UTF-8 CSV or TSV. Supply one pure gas, one adsorbent, one temperature and a consistent loading basis. The header is required.

```csv
bar,mol_kg,tolerance
0.5,3,0
1.5,4.5,0
```

These two synthetic exact points give Q = 6 mol/kg and K = 2/bar. Set the target to 2.5 bar to reproduce 5 mol/kg.

- **bar**, **Pa**, **kPa** or **MPa** names the absolute pressure unit for the entire first column. The calculation treats pressure as exact. The target, plot, readings and exported pressures always use bar. Affinity is in 1/bar.

For example, replace the first column above with `kPa`, `50` and `150`. The same 2.5 bar target still gives 5 mol/kg. [One bar is 100 kPa](https://www.nist.gov/blogs/taking-measure/under-pressure-blaise-pascal-barometer-and-bike-tires). Pressure accepts up to 11 integer and seven fractional digits. Values must convert exactly to multiples of 0.000001 bar (0.1 Pa) between 0.000001 and 999999.999999 bar. Finer values are rejected to preserve the measurement constraints. Convert gauge readings to absolute pressure before import.

- **mol_kg** is nonnegative uptake in mol/kg.
- **tolerance** is the nonnegative absolute half-width in mol/kg. Zero enforces equality. Choose tolerances from your measurement basis. The worksheet assigns no probability to the interval.

Use 2–50 readings, plain decimal points, up to six digits before and after the decimal point for loadings and tolerances, and no quoted fields. Files are limited to 20 kB. Replicates are separate constraints. Row numbers include the header. Refreshing resets your changes.

**When no model fits**, the worksheet flags one conflicting subset. Removing any one of those readings from that subset restores compatibility within it. Other conflicts may remain in the full table. Check units, measurement conditions, tolerances and model choice before excluding readings.

**Export CSV** records the target, included inputs with original row numbers and sampled bounds. Parameter columns repeat across rows. Multiply or combine independent interval endpoints only after checking joint feasibility. A pointwise edge may follow different parameter pairs at different pressures.

## Method

For pressure P in bar and loading q in mol/kg, use the [single-site Langmuir equation](https://pygaps.readthedocs.io/en/latest/reference/fitting.html).

```text
q(P) = Q K P / (1 + K P) = P / (a + b P)
a = 1 / (Q K)      b = 1 / Q
```

For a loading interval [L, U], clipped at zero, impose **L(a + bP) ≤ P ≤ U(a + bP)**. This gives linear constraints without fitting transformed residuals. The solver intersects their boundaries with one another and the coordinate axes, retaining points that satisfy every inequality. Scaled integers and homogeneous coordinates keep these feasibility checks exact for accepted decimal inputs.

Both parameters must be finite and positive. If the closed region lies entirely on an axis, the solver rejects it. Otherwise convexity permits positive solutions. Any positive lower reading bounds the region. On a bounded region, extrema of the denominator and limiting values of Q = 1/b and K = b/a can be obtained at vertices. When all lower limits are zero, the region extends towards larger a and b. In that case the lower loading limit is zero and each parameter ranges from zero to unbounded.

The worksheet reports infima and suprema. Some are approached only in a limit. Numerical outputs use double precision, and the chart connects samples. Read the target result for a specific pressure. Loading is zero at zero pressure for every finite model. A very steep limiting curve may appear compressed next to the axis.

## Scope and verification

These are deterministic bounds conditional on the chosen tolerances and model. No statistical confidence, physical validity or extrapolation accuracy is implied. Pressure uncertainty, mixtures, multiple sites, temperature dependence and nonideal gas corrections are outside scope. Check independent measurements before design use.

Run `node --test` on Node 22+ to test the actual embedded solver. Checks include direct inversion at the corners of a two-reading example, exact and limiting solutions, inconsistent replicates, CSV output and 100 generated parameter pairs.

[Research and alternatives](docs/research-2026-12-14.md) · [MIT license](LICENSE)
