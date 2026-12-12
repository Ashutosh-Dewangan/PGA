import { useMemo } from 'react';
import { CalendarClock, BarChart3, Compass, ArrowRight } from 'lucide-react';
import { useAppData, useRouter } from '../hooks/useAppContexts';
import { getTodayISO } from '../utils/dateUtils';
import { computePlanSummary } from '../utils/plannerUtils';
import { getJourneyById } from '../data/journeys';
import FocusTimer from '../components/dashboard/FocusTimer';
import AIAssistantCard from '../components/dashboard/AIAssistantCard';
import CalendarWidget from '../components/dashboard/CalendarWidget';
import MusicPlayer from '../components/dashboard/MusicPlayer';
import QuickActions from '../components/dashboard/QuickActions';
import TaskList from '../components/dashboard/TaskList';
import MoodCheckin from '../components/dashboard/MoodCheckin';

function Dashboard() {
  const { navigate } = useRouter();
  const {
    dailyPlansByDate,
    weeklyInsightsReports,
    userJourneys,
    tasks,
  } = useAppData();

  const todayIso = getTodayISO();
  const todayPlan = dailyPlansByDate?.[todayIso] || null;
  const planSummary = useMemo(() => computePlanSummary(todayPlan), [todayPlan]);
  const latestInsight = weeklyInsightsReports?.[0] || null;
  const activeJourney = useMemo(
    () => userJourneys.find((j) => j.status === 'active' || j.status === 'paused') || null,
    [userJourneys]
  );
  const activeJourneyDef = activeJourney ? getJourneyById(activeJourney.journeyId) : null;
  const completedTasksCount = useMemo(
    () => tasks.filter((t) => Boolean(t.done)).length,
    [tasks]
  );

  return (
    <div className="space-y-5">
      <div className="dashboard-grid">
        <FocusTimer />
        <AIAssistantCard />
        <CalendarWidget />
        <MusicPlayer />
        <QuickActions />
        <TaskList />
        <MoodCheckin />
      </div>

      {/* Connected PGA Growth & Planning Hub */}
      <section aria-label="Planning, Insights, and Journeys Hub" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white/80 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20 p-4 shadow-[0_5px_18px_rgba(91,65,112,0.08)] flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#6E4F8E] dark:text-[#E3AADD]">
              <CalendarClock size={15} />
              <span>AI Daily Planner</span>
            </div>
            <h2 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              {todayPlan
                ? `${planSummary.completed}/${planSummary.actionable} blocks done (${planSummary.completionPct}%)`
                : 'No schedule created for today yet'}
            </h2>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD]">
              Arrange tasks, goals, commitments, and breaks into a realistic daily timeline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/planner')}
            className="inline-flex items-center justify-between w-full px-3 py-2 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-bold text-[#483957] dark:text-[#F4E7F8] hover:brightness-95 transition"
          >
            <span>Open Daily Planner</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="rounded-2xl bg-white/80 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20 p-4 shadow-[0_5px_18px_rgba(91,65,112,0.08)] flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#5D539E] dark:text-[#C3C7F4]">
              <BarChart3 size={15} />
              <span>Weekly Personal Insights</span>
            </div>
            <h2 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              {latestInsight
                ? `Report saved (${latestInsight.weekStart})`
                : `${completedTasksCount} completed tasks ready to review`}
            </h2>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD]">
              Compare weekly momentum privately with explicit control over mood &amp; journal visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/insights')}
            className="inline-flex items-center justify-between w-full px-3 py-2 rounded-xl bg-[#C3C7F4]/40 dark:bg-[#313654] text-xs font-bold text-[#483957] dark:text-[#F4E7F8] hover:brightness-95 transition"
          >
            <span>View Weekly Insights</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="rounded-2xl bg-white/80 dark:bg-[#30273D]/90 border border-white/80 dark:border-[#C8A8E9]/20 p-4 shadow-[0_5px_18px_rgba(91,65,112,0.08)] flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#945368] dark:text-[#F6BCBA]">
              <Compass size={15} />
              <span>Guided Journeys</span>
            </div>
            <h2 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8]">
              {activeJourney && activeJourneyDef
                ? `${activeJourneyDef.title} (${activeJourney.completedDays.length}/${activeJourneyDef.durationDays} days)`
                : '6 structured growth & habit paths'}
            </h2>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD]">
              Daily bite-sized exercises for focus, self-discovery, habits, and calm confidence.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/journeys')}
            className="inline-flex items-center justify-between w-full px-3 py-2 rounded-xl bg-[#F2DDDC]/80 dark:bg-[#493748] text-xs font-bold text-[#483957] dark:text-[#F4E7F8] hover:brightness-95 transition"
          >
            <span>{activeJourney ? 'Continue Journey' : 'Explore Journeys'}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
