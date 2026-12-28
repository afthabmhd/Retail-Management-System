import React from 'react'
import { usePill } from '../../utils/motion'

export default function TabNav({ tabs = [], activeTab, onTabChange, label = 'Views' }){
  const ref = usePill(activeTab)
  return (
    <div ref={ref} className="tab-nav pill-track" role="group" aria-label={label}>
      {tabs.map(tab => (
        <button
          type="button"
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          aria-pressed={activeTab === tab.id}
          className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
        >
          {tab.label}
          {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  )
}
