import React, { Suspense, lazy } from 'react'

// The chart library is bigger than the rest of the app, so it only loads where charts are shown.
// The placeholder has the chart's size, so nothing moves when it arrives.
function onDemand(load, className){
  const Chart = lazy(load)
  return props => <Suspense fallback={<div className={className}></div>}><Chart {...props} /></Suspense>
}

export const DayChart = onDemand(() => import('./DayChart'), 'chart')
export const LineChart = onDemand(() => import('./LineChart'), 'chart-sm chart')
