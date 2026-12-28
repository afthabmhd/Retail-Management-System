import React from 'react'

// The arrow in a tile's corner. The whole tile is clickable, and onOpen gets the tile so the
// next view can grow out of it.
export default function TileLink({ label, onOpen }){
  return (
    <button type="button" className="tile-go" aria-label={label} title={label} onClick={e => onOpen(e.currentTarget.closest('.tile'))}>
      <i className="bx bx-right-arrow-alt" aria-hidden="true"></i>
    </button>
  )
}
