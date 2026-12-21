import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES, buildChartSeries } from '../../admin/adminState.js';

const STATUS_COLORS = {
  open: '#6b9e73',
  under_review: '#c9973e',
  in_progress: '#3b7ea1',
  resolved: '#235d43',
  rejected: '#b25b52',
};

const PRIORITY_COLORS = {
  low: '#8ca192',
  medium: '#c9a24b',
  high: '#cf6f3c',
  urgent: '#a63d35',
};

function StatusDonutChart({ series, total }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h2>Status Distribution</h2>
        <span>{total} total</span>
      </div>
      <div className="admin-donut-layout">
        <svg viewBox="0 0 140 140" className="admin-donut-svg" role="img" aria-label="Issue status distribution chart">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#eef1eb" strokeWidth="18" />
          {total > 0 && series.map(item => {
            if (item.count <= 0) return null;
            const length = (item.count / total) * circumference;
            const segment = (
              <circle
                key={item.key}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={STATUS_COLORS[item.key] || '#235d43'}
                strokeWidth="18"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += length;
            return segment;
          })}
          <text x="70" y="66" textAnchor="middle" className="admin-donut-total">{total}</text>
          <text x="70" y="84" textAnchor="middle" className="admin-donut-label">issues</text>
        </svg>
        <ul className="admin-chart-legend">
          {series.map(item => (
            <li key={item.key}>
              <span className="admin-legend-dot" style={{ backgroundColor: STATUS_COLORS[item.key] || '#235d43' }} />
              <span>{item.label}</span>
              <strong>{item.count}</strong>
              <small>{item.percent}%</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function HorizontalBarChart({ title, series, colorMap, total }) {
  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h2>{title}</h2>
        <span>{total} total</span>
      </div>
      <ul className="admin-bar-list">
        {series.map(item => (
          <li key={item.key}>
            <div className="admin-bar-meta">
              <span>{item.label}</span>
              <strong>{item.count} <small>({item.percent}%)</small></strong>
            </div>
            <div className="admin-bar-track" role="presentation">
              <div
                className="admin-bar-fill"
                style={{
                  width: `${item.percent}%`,
                  backgroundColor: colorMap?.[item.key] || '#235d43',
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardStatistics({ summary, breakdowns }) {
  const total = summary?.total ?? 0;
  const cards = [
    { label: 'Total Reported', value: total, tone: 'neutral' },
    { label: 'Open', value: summary?.open ?? 0, tone: 'open' },
    { label: 'Under Review', value: summary?.underReview ?? 0, tone: 'review' },
    { label: 'In Progress', value: summary?.inProgress ?? 0, tone: 'progress' },
    { label: 'Resolved', value: summary?.resolved ?? 0, tone: 'resolved' },
    { label: 'Rejected', value: summary?.rejected ?? 0, tone: 'rejected' },
    { label: 'High & Urgent', value: summary?.highAndUrgent ?? 0, tone: 'urgent' },
  ];

  const statusSeries = buildChartSeries(breakdowns?.byStatus, ISSUE_STATUSES, total);
  const prioritySeries = buildChartSeries(breakdowns?.byPriority, ISSUE_PRIORITIES, total);
  const categorySeries = buildChartSeries(breakdowns?.byCategory, ISSUE_CATEGORIES, total);

  return (
    <section className="admin-stats-section" aria-label="Dashboard statistics">
      <div className="admin-kpi-grid">
        {cards.map(card => (
          <article key={card.label} className={`admin-kpi-card tone-${card.tone}`}>
            <span className="admin-kpi-label">{card.label}</span>
            <strong className="admin-kpi-value">{card.value}</strong>
          </article>
        ))}
      </div>
      <div className="admin-charts-grid">
        <StatusDonutChart series={statusSeries} total={total} />
        <HorizontalBarChart title="Issues by Priority" series={prioritySeries} colorMap={PRIORITY_COLORS} total={total} />
        <HorizontalBarChart title="Issues by Category" series={categorySeries} total={total} />
      </div>
    </section>
  );
}
