import FocusTimer from '../components/dashboard/FocusTimer';
import AIAssistantCard from '../components/dashboard/AIAssistantCard';
import CalendarWidget from '../components/dashboard/CalendarWidget';
import MusicPlayer from '../components/dashboard/MusicPlayer';
import QuickActions from '../components/dashboard/QuickActions';
import TaskList from '../components/dashboard/TaskList';
import MoodCheckin from '../components/dashboard/MoodCheckin';

function Dashboard() {
  return (
    <div className="dashboard-grid">
      <FocusTimer />
      <AIAssistantCard />
      <CalendarWidget />
      <MusicPlayer />
      <QuickActions />
      <TaskList />
      <MoodCheckin />
    </div>
  );
}

export default Dashboard;
