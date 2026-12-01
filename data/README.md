# Data

Data files are **not** stored in git. Each teammate downloads them:

```bash
kaggle datasets download -d razanihababdellatif/smart-city-digital-twin-ecosystem-dataset -p data/raw --unzip
```

- `raw/`: original Kaggle files. Never edit these.
- `processed/`: cleaned or merged outputs created by our code.

Everything below is implemented in [`src/data.py`](../src/data.py). Call `load_traffic(load_config())` to get the modeling table.

## Tables

The dataset is a **synthetic** smart-city digital twin covering **2023-01-01 00:00 to 2025-12-31 23:00**, hourly, for **20 districts** (D01–D20). Every hourly table has 26,304 hours × 20 districts = **526,080** unique `(timestamp, district_id)` keys.

| File | Raw rows | Grain / key | What it contains | Notes |
|------|---------:|-------------|------------------|-------|
| `traffic.csv` | 527,132 | hour × district | volume, average speed, **congestion_index** (0–120), accidents, incidents, rush-hour/weekend flags, weather/event impact multipliers, sensor status | **Main table.** 1,052 exact duplicate rows. 5,265 rows with sensor `Communication-Loss`/`Outage-Affected` have all measurements NaN. Raw file is not time-sorted. |
| `weather.csv` | 526,080 | hour × district | temperature, humidity, rain, wind, clouds, condition, heatwave/heavy-rain/storm flags | ~1.25% NaN (sensor failures) |
| `public_transport.csv` | 526,080 | hour × district | passengers, service frequency, delay, occupancy, disruption flag | |
| `air_quality.csv` | 527,132 | hour × district | PM2.5, PM10, NO2, O3, CO, synthetic AQI + category, alert flag | 1,052 exact duplicate rows |
| `power_grid.csv` | 526,080 | hour × district | demand, capacity, solar/wind generation, grid load and stress, outage flag/duration | |
| `districts.csv` | 20 | district | static profile: type, area, population, density, activity indexes, road capacity, transit access, … | |
| `city_events.csv` | 300 | event | type, district, start/end time, expected & actual attendance, impact level | Interval data |
| `emergency_events.csv` | 12,928 | dispatch (minute) | type, severity, response time, traffic-related flag, outcome | Event data |
| `data_dictionary.csv` | 93 | column | description, unit and role of every column above | |

### How the tables relate

```
                     districts (district_id)
                            │ 1:N
traffic ──(timestamp, district_id)── weather / public_transport / air_quality / power_grid
   │
   ├── city_events:     event active in district during hour t+h   (interval → hourly)
   └── emergency_events: dispatches in district during hour t      (count per hour)
```

## Task: 1-hour-ahead traffic state forecasting

The raw data has **no traffic-state column**. We derive it from `congestion_index` measured **h = 1 hour later** for the same district (`forecast_horizon_h` in the config):

| `traffic_state` | `congestion_index` at t+1 | Share |
|---|---|---:|
| Free | < 25 | 52.1% |
| Moderate | 25 – < 50 | 31.1% |
| Heavy | ≥ 50 | 16.8% |

Each row is "district d at hour t". Its features are things known at hour t, and its label is the state at t+1.

- **Current-hour traffic measurements are allowed as features.** `congestion_index`, `average_speed_kmh` and `traffic_volume` at time t are almost the same as the label (speed and congestion have r = −0.96 in the same hour), but they are in the past relative to the label. That makes "persistence" (predicting that next hour's state equals the current one) a strong baseline at **77.9% test accuracy (0.750 macro-F1)**, and the models must beat it.
- **City events** are scheduled in advance, so we use the events active in the **target hour** (`event_next_hour`, `event_expected_attendance`). `actual_attendance` is not known in advance and is not used.
- **Emergency events** are counted for hour t (`emergency_count`, `emergency_traffic_related_count`).

## Cleaning rules (in `load_traffic`)

1. Drop exact duplicate rows in every table.
2. The label is looked up at exactly `(district, t + h)`, not with `shift()`. Rows whose t+h value is missing (sensor failure, or the last hour) are dropped. Rows whose **current** sensor failed are kept: their features are NaN and the pipeline's imputer fills them.
3. `sensor_status` from each table is renamed to `<table>_sensor_status`. The `grid_capacity_mwh` column in `districts` is dropped because `power_grid` already has it.
4. `drop_cols` removes 14 columns: `district_name` (duplicates `district_id`) and 13 redundant columns found in notebook 03, section 6. Nine are exact or near-exact copies of kept columns (e.g. `weekend_flag` = `is_weekend`, `accident_flag` = `accident_count > 0`, `grid_stress_index` = `grid_load_percent − 40` plus 5 for a heatwave and 5 for a storm, `feels_like_c` ≈ `temperature_c`). The other four are the non-traffic `*_sensor_status` columns, which are unrelated to the label. No column is dropped for leakage. Each column's reason is written next to it in `configs/config.yaml`.
5. Lag and rolling features (M4) are added per district before the target is built, if `features.add_lag_features` is true.

Result: **520,802 rows × 72 columns**, including `timestamp` and the target: 54 joined columns after `drop_cols`, plus 18 lag/rolling features.

## Split

`time_split(..., horizon_h=1)` cuts on unique timestamps: 70% train / 10% val / 20% test, oldest to newest. The **last h hours before each cut-off are dropped**, so no training row's label comes from the validation period, and none of the validation labels come from the test period.

| Split | Rows | Period |
|-------|-----:|--------|
| train | 364,528 | 2023-01-01 → 2025-02-06 |
| val | 52,057 | 2025-02-06 → 2025-05-26 |
| test | 104,177 | 2025-05-26 → 2025-12-31 |
