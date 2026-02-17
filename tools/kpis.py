
import pandas as pd
import matplotlib.pyplot as plt
from datetime import datetime, timedelta

# Config
TASKS_CSV = "tasks.csv"
SPRINT_START = "2026-02-17"  # YYYY-MM-DD
SPRINT_DAYS = 10

def parse_date(s):
    try:
        return None if not s or str(s).strip()=="" else pd.to_datetime(s).date()
    except Exception:
        return None

def main():
    tasks = pd.read_csv(TASKS_CSV)
    tasks['story_points'] = pd.to_numeric(tasks['story_points'], errors='coerce').fillna(0)
    start = pd.to_datetime(SPRINT_START).date()
    end = start + pd.Timedelta(days=SPRINT_DAYS-1)

    days = pd.date_range(start, end, freq='D').date
    remaining = []
    for d in days:
        burned = 0
        for _, row in tasks.iterrows():
            tdone = parse_date(row.get('test_done_date', '')) or parse_date(row.get('dev_done_date',''))
            if tdone and tdone <= d:
                burned += float(row['story_points'])
        total = float(tasks['story_points'].sum())
        remaining.append(max(total - burned, 0))

    ideal = [total - i*(total/(len(days)-1)) for i in range(len(days))] if len(days)>1 else [total]

    plt.figure(figsize=(8,4))
    plt.plot(days, remaining, marker='o', label='Actual remaining')
    plt.plot(days, ideal, linestyle='--', label='Ideal')
    plt.title('Sprint Burndown')
    plt.xlabel('Date')
    plt.ylabel('Story Points Remaining')
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.legend()
    plt.savefig('burndown.png', dpi=160)

    # KPI summary
    tolower = tasks['status'].astype(str).str.lower()
    done = tasks.loc[tolower.eq('done'), 'story_points'].sum()
    in_test = tasks.loc[tolower.eq('in-test'), 'story_points'].sum()
    in_dev = tasks.loc[tolower.eq('in-dev'), 'story_points'].sum()
    todo = tasks.loc[tolower.eq('todo'), 'story_points'].sum()
    total_points = float(tasks['story_points'].sum())

    summary = pd.DataFrame([{
        'total_points': total_points,
        'points_done': done,
        'points_in_test': in_test,
        'points_in_dev': in_dev,
        'points_todo': todo,
        'pct_done': (done/total_points*100 if total_points else 0)
    }])
    summary.to_csv('kpi_summary.csv', index=False)

    # KPI by requirement (explode CSV list)
    rows = []
    for _, row in tasks.iterrows():
        reqs = str(row['requirements']).split(',')
        for r in reqs:
            r = r.strip()
            if not r: continue
            rows.append({'requirement': r, 'status': row['status'], 'points': float(row['story_points'])})
    req_df = pd.DataFrame(rows)
    if not req_df.empty:
        pivot = req_df.pivot_table(index='requirement', columns='status', values='points', aggfunc='sum', fill_value=0)
        pivot.to_csv('kpi_by_requirement.csv')
    else:
        pd.DataFrame(columns=['requirement']).to_csv('kpi_by_requirement.csv', index=False)

if __name__ == "__main__":
    main()
