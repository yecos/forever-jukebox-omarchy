pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import QtCore
import Qt.labs.folderlistmodel
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
import qs.Ui

Panel {
  id: root
  moduleName: "yeco.forever-jukebox"
  manageIpc: false

  ShellIpc {
    target: "yeco.forever-jukebox"
    function open(): void { root.open() }
    function close(): void { root.close() }
    function toggle(): void { root.toggle() }
    function playPause(): void { root.playPause() }
    function stop(): void { if (player.running) player.write("stop\n") }
    function jump(): void { if (player.running && !root.paused) player.write("jump\n") }
    function status(): string {
      return JSON.stringify({opened: root.opened, playing: player.running,
                             paused: root.paused, jumps: root.jumpCount,
                             graph: !!root.graph, error: root.error})
    }
  }
  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  readonly property string helper: decodeURIComponent(Qt.resolvedUrl("jukebox.py").toString().replace(/^file:\/\//, ""))
  property var tracks: []
  property var currentTrack: null
  property var graph: null
  property bool paused: false
  property bool choosing: false
  property int progress: 0
  property int jumpCount: 0
  property string error: ""

  function refresh() { library.running = true }
  onOpenedChanged: {
    if (opened) refresh()
    else choosing = false
  }

  function selectTrack(track) {
    if (player.running || graphLoader.running) return
    error = ""
    graph = null
    currentTrack = track
    graphLoader.command = ["/usr/bin/python", helper, "graph", track.id]
    graphLoader.running = true
  }

  function playPause() {
    if (!graph || !currentTrack) return
    error = ""
    if (!player.running) {
      paused = false
      jumpCount = 0
      if (panel.loadedContent) panel.loadedContent.visualizer.reset()
      player.command = ["/usr/bin/python", helper, "play", currentTrack.id]
      player.running = true
    } else {
      player.write(paused ? "resume\n" : "pause\n")
      paused = !paused
    }
  }

  function importTrack(path) {
    choosing = false
    error = ""
    progress = 0
    importer.command = ["/usr/bin/python", helper, "import", path]
    importer.running = true
  }

  BarIconButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: "󰎆"
    tooltipText: "Forever Jukebox"
    active: root.opened || player.running
    onPressed: root.toggle()
  }

  Process {
    id: library
    command: ["/usr/bin/python", root.helper, "list"]
    stdout: StdioCollector {
      onStreamFinished: {
        try { root.tracks = JSON.parse(text) }
        catch (_) { root.error = "No se pudo leer la biblioteca." }
        if (!root.currentTrack && root.tracks.length) root.selectTrack(root.tracks[0])
      }
    }
    onExited: function(code) { if (code !== 0) root.error = "No se pudo abrir la biblioteca." }
  }

  Process {
    id: graphLoader
    stdout: StdioCollector {
      onStreamFinished: {
        try { root.graph = JSON.parse(text) }
        catch (_) { root.error = "No se pudo cargar el mapa de pulsos." }
      }
    }
  }

  Process {
    id: importer
    stdout: SplitParser {
      onRead: function(line) {
        const match = /^PROGRESS:(\d+):/.exec(line)
        if (match) root.progress = Math.max(root.progress, Math.min(100, Number(match[1])))
      }
    }
    onExited: function(code) {
      if (code !== 0) root.error = "No se pudo analizar el audio."
      root.refresh()
    }
  }

  Process {
    id: player
    stdinEnabled: true
    stdout: SplitParser {
      onRead: function(line) {
        const beat = /^BEAT:(\d+):(-?\d+)$/.exec(line)
        if (!beat) return
        const origin = Number(beat[2])
        if (origin >= 0) root.jumpCount++
        if (panel.loadedContent) panel.loadedContent.visualizer.beat(Number(beat[1]), origin)
      }
    }
    onExited: function(code) {
      root.paused = false
      if (panel.loadedContent) panel.loadedContent.visualizer.reset()
      if (code !== 0) root.error = "No se pudo reproducir la canción."
    }
  }

  KeyboardPanel {
    id: panel
    anchorItem: button
    owner: root
    bar: root.bar
    open: root.opened
    focusTarget: panel.loadedContent
    contentWidth: panel.fittedContentWidth(Style.space(380))
    contentHeight: panel.fittedContentHeight(panel.loadedContentHeight)

    content: FocusScope {
      property alias visualizer: classic
      implicitHeight: column.implicitHeight
      Keys.onEscapePressed: {
        if (root.choosing) root.choosing = false
        else root.close()
      }
      Keys.onSpacePressed: if (!root.choosing) root.playPause()
      Keys.onPressed: function(event) {
        if (!root.choosing && event.key === Qt.Key_J && player.running && !root.paused) {
          player.write("jump\n")
          event.accepted = true
        }
      }

      ColumnLayout {
        id: column
        width: parent.width
        spacing: Style.space(12)

        RowLayout {
          Layout.fillWidth: true
          spacing: Style.space(14)

          Text {
            text: "󰎆"
            textFormat: Text.PlainText
            color: Commons.Color.foreground
            font.family: Style.font.family
            font.pixelSize: Style.font.display
          }

          ColumnLayout {
            Layout.fillWidth: true
            spacing: Style.space(2)
            Text {
              Layout.fillWidth: true
              text: "Forever Jukebox"
              textFormat: Text.PlainText
              color: Commons.Color.foreground
              font.family: Style.font.family
              font.pixelSize: Style.font.title
              font.bold: true
              elide: Text.ElideRight
            }
            Text {
              Layout.fillWidth: true
              text: root.currentTrack ? root.currentTrack.title : "Biblioteca local"
              textFormat: Text.PlainText
              color: Commons.Color.foreground
              opacity: 0.7
              font.family: Style.font.family
              font.pixelSize: Style.font.body
              elide: Text.ElideRight
            }
          }

          PanelActionButton {
            iconText: root.choosing ? "󰅖" : "󰐕"
            tooltipText: root.choosing ? "Volver" : "Añadir canción"
            focusable: true
            enabled: !importer.running
            onClicked: root.choosing = !root.choosing
          }
        }

        Text {
          Layout.fillWidth: true
          visible: importer.running || root.error !== ""
          text: importer.running ? "Analizando… " + root.progress + "%" : root.error
          textFormat: Text.PlainText
          color: Commons.Color.foreground
          font.family: Style.font.family
          font.pixelSize: Style.font.body
          wrapMode: Text.Wrap
        }

        ColumnLayout {
          Layout.fillWidth: true
          visible: !root.choosing
          spacing: Style.space(8)

          PanelSectionHeader {
            Layout.fillWidth: true
            visible: !!root.graph
            text: "Classic"
          }

          Item {
            id: plot
            Layout.fillWidth: true
            Layout.preferredHeight: Style.space(232)
            visible: !!root.graph

            ClassicView {
              id: classic
              width: plot.width
              height: plot.height
              graph: root.graph
            }

            Repeater {
              model: classic.drawing
              delegate: Shape {
                required property var modelData
                width: plot.width
                height: plot.height
                ShapePath {
                  fillColor: modelData.fill
                  strokeColor: modelData.stroke
                  strokeWidth: modelData.width
                  capStyle: modelData.round ? ShapePath.RoundCap : ShapePath.FlatCap
                  PathSvg { path: modelData.path }
                }
              }
            }
          }

          RowLayout {
            Layout.fillWidth: true
            visible: !!root.graph
            PanelActionButton {
              iconText: player.running && !root.paused ? "󰏤" : "󰐊"
              tooltipText: player.running && !root.paused ? "Pausar" : "Reproducir"
              focusable: true
              onClicked: root.playPause()
            }
            PanelActionButton {
              iconText: "󰓛"
              tooltipText: "Detener"
              focusable: true
              enabled: player.running
              onClicked: player.write("stop\n")
            }
            PanelActionButton {
              iconText: "󰒟"
              tooltipText: "Saltar en la próxima rama"
              focusable: true
              enabled: player.running && !root.paused
              onClicked: player.write("jump\n")
            }
            Text {
              Layout.fillWidth: true
              horizontalAlignment: Text.AlignRight
              text: "Saltos: " + root.jumpCount
              textFormat: Text.PlainText
              color: Commons.Color.foreground
              font.family: Style.font.family
              font.pixelSize: Style.font.body
            }
          }

          PanelSectionHeader { Layout.fillWidth: true; text: "Biblioteca" }

          Text {
            visible: root.tracks.length === 0
            text: "Añade un archivo de audio con +."
            textFormat: Text.PlainText
            color: Commons.Color.foreground
            font.family: Style.font.family
            font.pixelSize: Style.font.body
          }

          ListView {
            Layout.fillWidth: true
            Layout.preferredHeight: Math.min(root.tracks.length, 4) * Style.space(34)
            clip: true
            model: root.tracks
            delegate: Button {
              required property var modelData
              width: ListView.view.width
              height: Style.space(34)
              text: modelData.title
              focusable: true
              bordered: root.currentTrack?.id === modelData.id
              enabled: !player.running && !graphLoader.running
              onClicked: root.selectTrack(modelData)
            }
          }
        }

        ColumnLayout {
          Layout.fillWidth: true
          visible: root.choosing
          spacing: Style.space(8)

          FolderListModel {
            id: files
            folder: StandardPaths.standardLocations(StandardPaths.MusicLocation)[0] || StandardPaths.standardLocations(StandardPaths.HomeLocation)[0]
            nameFilters: ["*.mp3", "*.wav", "*.flac", "*.ogg", "*.opus", "*.m4a", "*.aac", "*.webm"]
            showDirs: true
            showDirsFirst: true
          }

          RowLayout {
            Layout.fillWidth: true
            PanelActionButton {
              iconText: "󰁝"
              tooltipText: "Carpeta superior"
              focusable: true
              enabled: files.parentFolder.toString() !== ""
              onClicked: files.folder = files.parentFolder
            }
            Text {
              Layout.fillWidth: true
              text: decodeURIComponent(files.folder.toString().replace(/^file:\/\//, ""))
              textFormat: Text.PlainText
              color: Commons.Color.foreground
              font.family: Style.font.family
              font.pixelSize: Style.font.body
              elide: Text.ElideLeft
            }
          }

          ListView {
            Layout.fillWidth: true
            Layout.preferredHeight: Style.space(232)
            clip: true
            model: files
            delegate: Button {
              required property string fileName
              required property string filePath
              required property url fileUrl
              required property bool fileIsDir
              width: ListView.view.width
              height: Style.space(34)
              text: fileIsDir ? "󰉋  " + fileName : fileName
              focusable: true
              onClicked: {
                if (fileIsDir) files.folder = fileUrl
                else root.importTrack(filePath)
              }
            }
          }
        }
      }
    }
  }
}
