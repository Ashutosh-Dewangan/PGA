import { useRouter } from '../../hooks/useAppContexts';

const SELF_HELP_ITEMS = [
  { label: 'Journal', route: '/space', state: { tab: 'journal' } },
  { label: 'Practices', route: '/break', state: null },
  { label: 'Goals', route: '/goals', state: null },
  { label: 'Learn', route: '/learn', state: null },
  { label: 'Mood Log', route: '/progress', state: null },
];

export function QuickActions() {
  const { navigate } = useRouter();

  return (
    <section className="self-help">
      <h2>Self Help</h2>
      <div className="help-tags">
        {SELF_HELP_ITEMS.map((item, i) => (
          <button
            key={item.label}
            type="button"
            className={`tag tag-${i} hover:brightness-95 transition`}
            onClick={() => navigate(item.route, item.state)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default QuickActions;
