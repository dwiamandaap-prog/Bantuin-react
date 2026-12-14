function FeedTabs({ tabs, activeTab, onTabChange }) {
  return (
    <div className="feed-tabs">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          className={`feed-tab${activeTab === tab ? ' active' : ''}`}
          onClick={() => onTabChange(tab)}
          aria-pressed={activeTab === tab}
        >
          {tab}
        </button>
      ))}
    </div>
  )
}

export default FeedTabs
