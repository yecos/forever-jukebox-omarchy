pragma ComponentBehavior: Bound
import QtQuick
import qs.Commons as Commons
import "Classic.js" as Upstream

Item {
  id: root


  property var graph: null
  property var renderer: null
  property var visualizationState: null
  readonly property var upstream: Upstream.newRenderer()
  readonly property var drawing: base.paths.concat(tiles.paths, overlay.paths)
  readonly property color accent: Commons.Color.accent



  function flush() {
    if (base.paint) base.paint()
    if (tiles.paint) tiles.paint()
    if (overlay.paint) overlay.paint()
  }

  function draw() {
    if (width <= 0 || height <= 0)
      return
    if (!renderer) {
      renderer = upstream.create(root, [base, overlay, tiles], fade, {
        "--beat-highlight": String(accent),
        "--edge-stroke": "rgba(160, 175, 205, 0.16)"
      })
    }
    renderer.resizeNow()
    if (graph && !visualizationState) {
      visualizationState = upstream.visualizationData(graph, String(accent))
      renderer.setData(visualizationState)
    }
    flush()
  }

  function beat(index, origin) {
    if (!visualizationState || index < 0 || index >= visualizationState.beatVisits.length)
      return
    visualizationState.beatVisits[index]++
    renderer.update(index, origin >= 0, origin >= 0 ? origin : null)
    flush()
  }

  function reset() {
    if (renderer) {
      renderer.reset()
      flush()
    }
  }

  onGraphChanged: {
    visualizationState = null
    reset()
    draw()
  }
  onWidthChanged: Qt.callLater(draw)
  onHeightChanged: Qt.callLater(draw)

  Timer {
    id: fade
    property var callback
    onTriggered: if (callback) {
      callback()
      root.flush()
    }
  }

  component PaintLayer: Item {
    id: layer
    width: root.width
    height: root.height
    property var paths: []

    property bool tileLayer: false
    property var paint
  }

  PaintLayer { id: base }
  PaintLayer { id: tiles; tileLayer: true }
  PaintLayer { id: overlay }
}
