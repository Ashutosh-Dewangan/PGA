import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useAppData, useRouter } from '../../hooks/useAppContexts';

const DISTRIBUTION_CATEGORIES = ['Calm', 'Distracted', 'Focused', 'Neutral', 'Tired', 'Stressed'];

export function MoodCheckin() {
  const { moodEntries } = useAppData();
  const { navigate } = useRouter();

  const trendData = useMemo(() => {
    if (!moodEntries.length) return [];
    return [...moodEntries]
      .slice(0, 7)
      .reverse()
      .map((entry) => {
        const d = new Date(entry.date);
        const day = Number.isNaN(d.getTime())
          ? entry.date
          : d.toLocaleDateString('en-IN', { weekday: 'short' });
        return { day, mood: entry.score };
      });
  }, [moodEntries]);

  const radarData = useMemo(() => {
    const base = {
      Calm: 70,
      Distracted: 40,
      Focused: 80,
      Neutral: 55,
      Tired: 35,
      Stressed: 25,
    };

    if (!moodEntries.length) return [];

    const counts = {};
    moodEntries.forEach((m) => {
      const key = m.mood === 'Grateful' ? 'Calm' : m.mood;
      counts[key] = (counts[key] || 0) + 1;
    });

    return DISTRIBUTION_CATEGORIES.map((category) => ({
      mood: category,
      value: Math.min(100, (counts[category] ? counts[category] * 25 + 30 : base[category])),
    }));
  }, [moodEntries]);

  return (
    <>
      <section className="panel trends-panel flex flex-col justify-between">
        <div className="flex items-center justify-between mb-1">
          <h2 className="!mb-0">Mood Trends</h2>
          <button
            type="button"
            onClick={() => navigate('/progress')}
            className="text-[10px] font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
          >
            Check in
          </button>
        </div>

        {trendData.length === 0 ? (
          <div className="h-[115px] flex items-center justify-center text-xs text-[#8E7E98] text-center">
            No mood check-ins yet. Log one in My Progress.
          </div>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E3AADD" stopOpacity={0.65} />
                    <stop offset="100%" stopColor="#C3C7F4" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid rgba(200,168,233,0.4)',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="#C8A8E9"
                  strokeWidth={3}
                  fill="url(#moodGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="panel mood-panel flex flex-col justify-between">
        <div className="flex items-center justify-between mb-1">
          <h2 className="!mb-0">Mood Distribution</h2>
          <button
            type="button"
            onClick={() => navigate('/progress')}
            className="text-[10px] font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
          >
            Analytics
          </button>
        </div>

        {radarData.length === 0 ? (
          <div className="h-[200px] flex flex-col items-center justify-center gap-2 text-xs text-[#8E7E98] text-center">
            <span>Add mood entries to view your pattern.</span>
            <button
              type="button"
              onClick={() => navigate('/progress')}
              className="px-3 py-1.5 rounded-xl bg-[#F4E7F8] text-[#483957] font-bold text-[11px]"
            >
              Open My Progress
            </button>
          </div>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="mood" tick={{ fontSize: 10 }} />
                <Radar
                  dataKey="value"
                  stroke="#C8A8E9"
                  fill="#E3AADD"
                  fillOpacity={0.5}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </>
  );
}

export default MoodCheckin;
