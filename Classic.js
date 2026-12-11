function newRenderer() {
var Classic = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // work/native-jukebox/adapter.ts
  var adapter_exports = {};
  __export(adapter_exports, {
    browserDocument: () => browserDocument,
    browserStyles: () => browserStyles,
    browserWindow: () => browserWindow,
    create: () => create,
    visualizationData: () => visualizationData
  });

  // work/forever-jukebox/packages/shared/src/engine/graph.ts
  var TIMBRE_WEIGHT = 1;
  var PITCH_WEIGHT = 10;
  var LOUD_START_WEIGHT = 1;
  var LOUD_MAX_WEIGHT = 1;
  var DURATION_WEIGHT = 100;
  var CONFIDENCE_WEIGHT = 1;
  var MAX_THRESHOLD = 80;
  function euclideanDistance(v1, v2) {
    let sum = 0;
    for (let i = 0; i < v1.length; i += 1) {
      const delta = v2[i] - v1[i];
      sum += delta * delta;
    }
    return Math.sqrt(sum);
  }
  function getSegmentDistance(seg1, seg2) {
    const timbre = euclideanDistance(seg1.timbre, seg2.timbre);
    const pitch = euclideanDistance(seg1.pitches, seg2.pitches);
    const loudStart = Math.abs(seg1.loudness_start - seg2.loudness_start);
    const loudMax = Math.abs(seg1.loudness_max - seg2.loudness_max);
    const duration = Math.abs(seg1.duration - seg2.duration);
    const confidence = Math.abs(seg1.confidence - seg2.confidence);
    return timbre * TIMBRE_WEIGHT + pitch * PITCH_WEIGHT + loudStart * LOUD_START_WEIGHT + loudMax * LOUD_MAX_WEIGHT + duration * DURATION_WEIGHT + confidence * CONFIDENCE_WEIGHT;
  }
  function beatPairDistance(q1, q2) {
    if (q1.overlappingSegments.length === 0) {
      return Number.POSITIVE_INFINITY;
    }
    let sum = 0;
    for (let j = 0; j < q1.overlappingSegments.length; j += 1) {
      const seg1 = q1.overlappingSegments[j];
      let distance = 100;
      if (j < q2.overlappingSegments.length) {
        const seg2 = q2.overlappingSegments[j];
        if (seg1.which !== seg2.which) {
          distance = getSegmentDistance(seg1, seg2);
        }
      }
      sum += distance;
    }
    const pdistance = q1.indexInParent !== void 0 && q2.indexInParent !== void 0 && q1.indexInParent === q2.indexInParent ? 0 : 100;
    return sum / q1.overlappingSegments.length + pdistance;
  }
  var GOOD_MATCH_PERCENT = 50;
  var FAIR_MATCH_PERCENT = 25;
  function beatPairMatch(q1, q2) {
    const distance = beatPairDistance(q1, q2);
    const percent = Number.isFinite(distance) ? Math.round(Math.max(0, 1 - distance / MAX_THRESHOLD) * 100) : 0;
    const sameBarPosition = q1.indexInParent !== void 0 && q1.indexInParent === q2.indexInParent;
    let quality = "poor";
    if (sameBarPosition && percent >= GOOD_MATCH_PERCENT) {
      quality = "good";
    } else if (sameBarPosition && percent >= FAIR_MATCH_PERCENT) {
      quality = "fair";
    }
    return { distance, percent, sameBarPosition, quality };
  }

  // work/forever-jukebox/packages/shared/src/engine/selection.ts
  var MIN_CUSTOM_ANCHOR_GAP = 4;
  function moveCustomAnchorEnd(beatCount, anchor, end, index) {
    if (end === "src") {
      const min = anchor.dest + MIN_CUSTOM_ANCHOR_GAP;
      return { src: Math.max(min, Math.min(index, beatCount - 1)), dest: anchor.dest };
    }
    const max = anchor.src - MIN_CUSTOM_ANCHOR_GAP;
    return { src: anchor.src, dest: Math.max(0, Math.min(index, max)) };
  }

  // work/forever-jukebox/packages/shared/src/constants/visualization.ts
  var BEAT_SELECT_RADIUS_PX = 8;
  var EDGE_SELECT_RADIUS_PX = 8;
  var MAX_EDGE_SAMPLES = 300;
  var MAX_EDGES_BASE = 2500;
  var BEAT_AVOID_RADIUS_PX = 6;
  var ANCHOR_HIGHLIGHT_COLOR = "#ff2d2d";
  var ANCHOR_MATCH_COLORS = {
    good: "#3ddc84",
    fair: "#ffb020",
    poor: ANCHOR_HIGHLIGHT_COLOR
  };
  var VISUALIZATION_LABELS = [
    "Arc",
    "Classic",
    "Galaxy",
    "Grid",
    "Infinite",
    "Wave"
  ];
  var DEFAULT_VISUALIZATION_INDEX = Math.max(
    0,
    VISUALIZATION_LABELS.indexOf("Classic")
  );

  // work/forever-jukebox/packages/shared/src/viz/JukeboxViz.ts
  var BEAT_DOT_RADIUS_PX = 2;
  var BEAT_CURSOR_RADIUS_PX = 10;
  var CLASSIC_RADIUS_RATIO = 0.4;
  var TILE_MAX_HEIGHT_RATIO = 0.1;
  var TILE_MAX_WIDTH_RATIO = 0.03;
  var TILE_MARKER_MIN_WIDTH_PX = 3;
  var BEAT_HOVER_ALPHA = 0.6;
  var HOVER_BRANCH_LINE_WIDTH_PX = 1.8;
  var TILE_MIN_LINE_LENGTH_PX = 0.01;
  var TILE_BASE_STEPS = 4;
  var TILE_MAX_STEPS = 12;
  var JUMP_FADE_MS = 1e3;
  var JUMP_FADE_STEPS = 12;
  var ANCHOR_HANDLE_RADIUS_PX = 7;
  var ANCHOR_ACTIVE_RING_RADIUS_PX = 12;
  var ANCHOR_ARROW_LENGTH_PX = 11;
  var ANCHOR_HANDLE_HIT_MOUSE_PX = 12;
  var ANCHOR_HANDLE_HIT_TOUCH_PX = 22;
  var CanvasViz = class {
    constructor(container, positioner, options = {}) {
      __publicField(this, "container");
      __publicField(this, "baseCanvas");
      __publicField(this, "overlayCanvas");
      __publicField(this, "baseCtx");
      __publicField(this, "overlayCtx");
      __publicField(this, "tileCanvas", null);
      __publicField(this, "tileCtx", null);
      __publicField(this, "size", { width: 0, height: 0 });
      __publicField(this, "dpr", 0);
      __publicField(this, "data", null);
      __publicField(this, "positions", []);
      __publicField(this, "center", { x: 0, y: 0 });
      __publicField(this, "bendCache", /* @__PURE__ */ new Map());
      __publicField(this, "currentIndex", -1);
      __publicField(this, "jumpLine", null);
      __publicField(this, "selectedEdge", null);
      __publicField(this, "overlayTimerId", null);
      __publicField(this, "jumpFadeColors", []);
      __publicField(this, "background");
      __publicField(this, "backgroundFill", null);
      __publicField(this, "paintedVisits", []);
      __publicField(this, "tileScale", 1);
      __publicField(this, "hoveredBeat", null);
      __publicField(this, "onSelect", null);
      __publicField(this, "onEdgeSelect", null);
      // Non-null while the user edits the custom anchor; holds beat indexes, never pixels.
      __publicField(this, "anchorEdit", null);
      __publicField(this, "anchorDrag", null);
      __publicField(this, "onAnchorEditChange", null);
      __publicField(this, "onAnchorEditCommit", null);
      __publicField(this, "positioner");
      __publicField(this, "forceBendEdges");
      __publicField(this, "edgeControlPointResolver");
      __publicField(this, "visible", true);
      __publicField(this, "anchorHighlightEnabled", false);
      __publicField(this, "edgeGeometry", /* @__PURE__ */ new WeakMap());
      __publicField(this, "theme", {
        edgeStroke: "rgba(74, 199, 255, 0.12)",
        beatFill: "rgba(255, 215, 130, 0.55)",
        edgeSelected: "#ff5b5b",
        beatHighlight: "#ffd46a",
        beatHighlightRgb: null
      });
      __publicField(this, "handlePointerDown", (event) => {
        var _a;
        if (!this.anchorEdit || !this.data || !this.visible || this.anchorDrag) {
          return;
        }
        const end = this.anchorHandleAt(this.pointerPosition(event), event.pointerType);
        if (!end) {
          return;
        }
        event.preventDefault();
        try {
          this.overlayCanvas.setPointerCapture(event.pointerId);
        } catch (e) {
        }
        this.anchorDrag = { pointerId: event.pointerId, origin: __spreadValues({}, this.anchorEdit) };
        this.anchorEdit = __spreadProps(__spreadValues({}, this.anchorEdit), { active: end });
        this.overlayCanvas.style.cursor = "grabbing";
        this.drawOverlay();
        (_a = this.onAnchorEditChange) == null ? void 0 : _a.call(this, __spreadValues({}, this.anchorEdit));
      });
      // A touch on a handle must not scroll the page; a swipe anywhere else still does.
      __publicField(this, "handleTouchStart", (event) => {
        const touch = event.touches[0];
        if (this.anchorEdit && this.visible && touch && this.anchorHandleAt(this.pointerPosition(touch), "touch")) {
          event.preventDefault();
        }
      });
      __publicField(this, "handlePointerUp", (event) => {
        var _a;
        if (!this.anchorDrag || event.pointerId !== this.anchorDrag.pointerId || !this.anchorEdit) {
          return;
        }
        this.releaseAnchorPointer(event.pointerId);
        this.anchorDrag = null;
        this.overlayCanvas.style.cursor = "grab";
        (_a = this.onAnchorEditCommit) == null ? void 0 : _a.call(this, __spreadValues({}, this.anchorEdit));
      });
      __publicField(this, "handlePointerCancel", (event) => {
        if (this.anchorDrag && event.pointerId === this.anchorDrag.pointerId) {
          this.releaseAnchorPointer(event.pointerId);
          this.cancelAnchorDrag();
        }
      });
      __publicField(this, "handleCanvasClick", (event) => {
        if (!this.data || !this.visible || this.anchorEdit) {
          return;
        }
        const rect = this.overlayCanvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        if (this.onSelect) {
          const beatIndex = this.beatIndexAt(x, y);
          if (beatIndex !== null) {
            if (this.onEdgeSelect && this.selectedEdge) {
              this.onEdgeSelect(null);
            }
            this.onSelect(beatIndex);
            return;
          }
        }
        if (this.onEdgeSelect) {
          const edgeThreshold = EDGE_SELECT_RADIUS_PX;
          let bestEdge = null;
          let bestEdgeDist = Infinity;
          for (const edge of this.data.edges) {
            if (edge.deleted) {
              continue;
            }
            const from = this.positions[edge.src.which];
            const to = this.positions[edge.dest.which];
            if (!from || !to) {
              continue;
            }
            const geometry = this.getEdgeGeometry(edge);
            if (!geometry) {
              continue;
            }
            const dist = geometry.bend && geometry.control ? distanceToQuadratic(
              { x, y },
              from,
              { x: geometry.control[0], y: geometry.control[1] },
              to
            ) : distanceToSegment(x, y, from.x, from.y, to.x, to.y);
            if (dist < bestEdgeDist) {
              bestEdgeDist = dist;
              bestEdge = edge;
            }
          }
          if (bestEdge && bestEdgeDist <= edgeThreshold) {
            const nextEdge = this.selectedEdge === bestEdge ? null : bestEdge;
            this.onEdgeSelect(nextEdge);
            return;
          }
          if (this.selectedEdge) {
            this.onEdgeSelect(null);
          }
        }
      });
      __publicField(this, "handlePointerMove", (event) => {
        if (!this.data || !this.visible) {
          return;
        }
        if (this.anchorDrag) {
          if (event.pointerId === this.anchorDrag.pointerId) {
            this.moveAnchorDrag(event);
          }
          return;
        }
        if (this.anchorEdit) {
          const over = this.anchorHandleAt(this.pointerPosition(event), event.pointerType);
          this.overlayCanvas.style.cursor = over ? "grab" : "";
          return;
        }
        if (event.pointerType === "touch") {
          this.setHoveredBeat(null);
          return;
        }
        const rect = this.overlayCanvas.getBoundingClientRect();
        this.setHoveredBeat(
          this.beatIndexAt(event.clientX - rect.left, event.clientY - rect.top)
        );
      });
      __publicField(this, "handlePointerLeave", () => {
        this.setHoveredBeat(null);
      });
      var _a, _b;
      this.container = container;
      this.positioner = positioner;
      this.forceBendEdges = (_a = options.forceBendEdges) != null ? _a : false;
      this.edgeControlPointResolver = (_b = options.edgeControlPointResolver) != null ? _b : null;
      this.background = options.background;
      this.baseCanvas = browserDocument.createElement("canvas");
      this.overlayCanvas = browserDocument.createElement("canvas");
      const baseCtx = this.baseCanvas.getContext("2d", { alpha: !this.background });
      const overlayCtx = this.overlayCanvas.getContext("2d");
      if (!baseCtx || !overlayCtx) {
        throw new Error("Canvas not supported");
      }
      this.baseCtx = baseCtx;
      this.overlayCtx = overlayCtx;
      if (options.beatTiles) {
        this.tileCanvas = browserDocument.createElement("canvas");
        const tileCtx = this.tileCanvas.getContext("2d");
        if (!tileCtx) {
          throw new Error("Canvas not supported");
        }
        this.tileCtx = tileCtx;
      }
      this.container.append(...this.canvases);
      this.applyCanvasStyles();
      this.updateTheme();
      this.resize();
      if (options.enableInteraction !== false) {
        this.overlayCanvas.addEventListener("click", this.handleCanvasClick);
        this.overlayCanvas.addEventListener("pointermove", this.handlePointerMove);
        this.overlayCanvas.addEventListener("pointerleave", this.handlePointerLeave);
        this.overlayCanvas.addEventListener("pointerdown", this.handlePointerDown);
        this.overlayCanvas.addEventListener("pointerup", this.handlePointerUp);
        this.overlayCanvas.addEventListener("pointercancel", this.handlePointerCancel);
        this.overlayCanvas.addEventListener("touchstart", this.handleTouchStart, { passive: false });
      }
    }
    setVisible(visible) {
      if (visible === this.visible) {
        return;
      }
      this.visible = visible;
      const display = visible ? "block" : "none";
      for (const canvas of this.canvases) {
        canvas.style.display = display;
      }
      if (visible && this.data) {
        this.drawBase();
        this.drawTiles();
        this.drawOverlay();
      } else if (visible) {
        this.drawBase();
      } else {
        this.clearHoveredBeat();
        this.cancelOverlayAnimation();
      }
    }
    setData(data) {
      this.data = data;
      this.clearHoveredBeat();
      this.computePositions();
      this.computeEdgeGeometry();
      this.drawBase();
      this.drawTiles();
      this.drawOverlay();
    }
    refresh() {
      if (!this.data) {
        return;
      }
      this.updateTheme();
      this.drawBase();
      this.drawTiles();
      this.drawOverlay();
    }
    update(currentIndex, lastJumped, previousIndex) {
      this.syncTiles();
      if (currentIndex === this.currentIndex && !lastJumped) {
        return;
      }
      this.currentIndex = currentIndex;
      if (lastJumped && previousIndex !== null) {
        this.jumpLine = {
          from: previousIndex,
          to: currentIndex,
          at: performance.now(),
          control: this.resolveJumpControl(previousIndex, currentIndex)
        };
      }
      this.drawOverlay();
    }
    reset() {
      this.currentIndex = -1;
      this.jumpLine = null;
      this.selectedEdge = null;
      this.cancelOverlayAnimation();
      this.syncTiles();
      this.drawOverlay();
    }
    destroy() {
      this.cancelAnchorDrag();
      this.overlayCanvas.removeEventListener("click", this.handleCanvasClick);
      this.overlayCanvas.removeEventListener("pointermove", this.handlePointerMove);
      this.overlayCanvas.removeEventListener("pointerleave", this.handlePointerLeave);
      this.overlayCanvas.removeEventListener("pointerdown", this.handlePointerDown);
      this.overlayCanvas.removeEventListener("pointerup", this.handlePointerUp);
      this.overlayCanvas.removeEventListener("pointercancel", this.handlePointerCancel);
      this.overlayCanvas.removeEventListener("touchstart", this.handleTouchStart);
      for (const canvas of this.canvases) {
        canvas.width = 0;
        canvas.height = 0;
        canvas.remove();
      }
      this.data = null;
      this.positions = [];
      this.edgeGeometry = /* @__PURE__ */ new WeakMap();
      this.bendCache.clear();
      this.cancelOverlayAnimation();
    }
    setOnSelect(handler) {
      this.onSelect = handler;
    }
    setOnEdgeSelect(handler) {
      this.onEdgeSelect = handler;
    }
    setSelectedEdge(edge) {
      this.selectedEdge = edge;
      this.drawOverlay();
    }
    setAnchorHighlightEnabled(enabled) {
      if (enabled === this.anchorHighlightEnabled) {
        return;
      }
      this.anchorHighlightEnabled = enabled;
      this.drawBase();
    }
    setOnAnchorEditChange(handler) {
      this.onAnchorEditChange = handler;
    }
    setOnAnchorEditCommit(handler) {
      this.onAnchorEditCommit = handler;
    }
    // Apps echo each drag step back here, so hover and cursor reset only when edit mode turns on or off.
    setAnchorEdit(state) {
      const current = this.anchorEdit;
      if (state && current && state.src === current.src && state.dest === current.dest && state.active === current.active) {
        return;
      }
      const modeChanged = state === null !== (current === null);
      this.anchorEdit = state ? __spreadValues({}, state) : null;
      if (!state) {
        this.anchorDrag = null;
      }
      if (modeChanged) {
        this.clearHoveredBeat();
      }
      this.drawOverlay();
    }
    resizeNow() {
      this.resize();
    }
    // In stacking order, bottom to top.
    get canvases() {
      return this.tileCanvas ? [this.baseCanvas, this.tileCanvas, this.overlayCanvas] : [this.baseCanvas, this.overlayCanvas];
    }
    applyCanvasStyles() {
      for (const canvas of this.canvases) {
        canvas.style.position = "absolute";
        canvas.style.inset = "0";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
      }
    }
    resize() {
      var _a;
      const rect = this.container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return;
      }
      const dpr = browserWindow.devicePixelRatio || 1;
      if (rect.width === this.size.width && rect.height === this.size.height && dpr === this.dpr) {
        return;
      }
      this.dpr = dpr;
      this.size = { width: rect.width, height: rect.height };
      this.clearHoveredBeat();
      for (const canvas of this.canvases) {
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
      }
      this.baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      (_a = this.tileCtx) == null ? void 0 : _a.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.background) {
        const x = rect.width / 2;
        const y = rect.height / 2;
        this.backgroundFill = this.baseCtx.createRadialGradient(x, y, 0, x, y, Math.min(x, y));
        this.backgroundFill.addColorStop(0, this.background.inner);
        this.backgroundFill.addColorStop(1, this.background.outer);
      }
      if (this.data) {
        this.computePositions();
        this.computeEdgeGeometry();
        this.drawBase();
        this.drawTiles();
        this.drawOverlay();
      } else {
        this.drawBase();
      }
    }
    computePositions() {
      if (!this.data) {
        return;
      }
      const { width, height } = this.size;
      this.positions = this.positioner(this.data, width, height);
      this.center = { x: width / 2, y: height / 2 };
      this.bendCache.clear();
      if (this.jumpLine) {
        this.jumpLine.control = this.resolveJumpControl(this.jumpLine.from, this.jumpLine.to);
      }
    }
    computeEdgeGeometry() {
      if (!this.data) {
        return;
      }
      this.edgeGeometry = /* @__PURE__ */ new WeakMap();
      for (const edge of this.data.edges) {
        if (edge.deleted) {
          continue;
        }
        const from = this.positions[edge.src.which];
        const to = this.positions[edge.dest.which];
        if (!from || !to) {
          continue;
        }
        this.edgeGeometry.set(
          edge,
          this.resolveEdgeGeometry(edge, from, to, edge.src.which, edge.dest.which)
        );
      }
    }
    updateTheme() {
      const styles = browserStyles(browserDocument.documentElement);
      this.theme.edgeStroke = styles.getPropertyValue("--edge-stroke").trim() || this.theme.edgeStroke;
      this.theme.beatFill = styles.getPropertyValue("--beat-fill").trim() || this.theme.beatFill;
      this.theme.edgeSelected = styles.getPropertyValue("--edge-selected").trim() || this.theme.edgeSelected;
      this.theme.beatHighlight = styles.getPropertyValue("--beat-highlight").trim() || this.theme.beatHighlight;
      this.theme.beatHighlightRgb = this.parseThemeColor(this.theme.beatHighlight);
      this.jumpFadeColors = Array.from(
        { length: JUMP_FADE_STEPS },
        (_, step) => this.resolveBeatHighlightColor(1 - step / JUMP_FADE_STEPS)
      );
    }
    parseThemeColor(color) {
      const value = color.trim();
      if (value.startsWith("#")) {
        const hex = value.slice(1);
        const normalized = hex.length === 3 ? hex.split("").map((ch) => ch + ch).join("") : hex.slice(0, 6);
        const r = Number.parseInt(normalized.slice(0, 2), 16);
        const g = Number.parseInt(normalized.slice(2, 4), 16);
        const b = Number.parseInt(normalized.slice(4, 6), 16);
        if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
          return { r, g, b };
        }
      }
      const match = /rgba?\(([^)]+)\)/i.exec(value);
      if (match) {
        const parts = match[1].split(",").map((val) => Number.parseFloat(val));
        if (parts.length >= 3 && parts.every((val) => Number.isFinite(val))) {
          return { r: parts[0], g: parts[1], b: parts[2] };
        }
      }
      return null;
    }
    // An opaque base starts black, so its background is painted even before data arrives.
    drawBase() {
      var _a;
      if (!this.visible || !this.data && !this.backgroundFill) {
        return;
      }
      const { width, height } = this.size;
      if (this.backgroundFill) {
        this.baseCtx.fillStyle = this.backgroundFill;
        this.baseCtx.fillRect(0, 0, width, height);
      } else {
        this.baseCtx.clearRect(0, 0, width, height);
      }
      if (!this.data) {
        return;
      }
      this.baseCtx.save();
      this.baseCtx.lineWidth = 1;
      const edges = this.data.edges;
      const step = edges.length > MAX_EDGES_BASE ? Math.ceil(edges.length / MAX_EDGES_BASE) : 1;
      this.baseCtx.strokeStyle = this.theme.edgeStroke;
      this.baseCtx.beginPath();
      for (let i = 0; i < edges.length; i += step) {
        const edge = edges[i];
        if (edge.deleted) {
          continue;
        }
        const from = this.positions[edge.src.which];
        const to = this.positions[edge.dest.which];
        if (!from || !to) {
          continue;
        }
        const geometry = this.getEdgeGeometry(edge);
        this.baseCtx.moveTo(from.x, from.y);
        if ((geometry == null ? void 0 : geometry.bend) && geometry.control) {
          this.baseCtx.quadraticCurveTo(
            geometry.control[0],
            geometry.control[1],
            to.x,
            to.y
          );
        } else {
          this.baseCtx.lineTo(to.x, to.y);
        }
      }
      if (edges.length > 0) {
        this.baseCtx.stroke();
      }
      const highlightedAnchorEdgeId = (_a = this.data.userAnchorEdgeId) != null ? _a : this.anchorHighlightEnabled ? this.data.anchorEdgeId : null;
      if (highlightedAnchorEdgeId !== null) {
        for (const edge of edges) {
          if (edge.deleted || edge.id !== highlightedAnchorEdgeId) {
            continue;
          }
          this.drawEdge(this.baseCtx, edge, ANCHOR_HIGHLIGHT_COLOR, 1.8);
          break;
        }
      }
      if (!this.tileCanvas) {
        this.baseCtx.fillStyle = this.theme.beatFill;
        this.baseCtx.beginPath();
        for (const p of this.positions) {
          this.baseCtx.moveTo(p.x + BEAT_DOT_RADIUS_PX, p.y);
          this.baseCtx.arc(p.x, p.y, BEAT_DOT_RADIUS_PX, 0, Math.PI * 2);
        }
        this.baseCtx.fill();
      }
      this.baseCtx.restore();
    }
    drawTiles() {
      if (!this.tileCtx || !this.data || !this.visible) {
        return;
      }
      const { beatVisits: visits, beatColors } = this.data;
      this.paintedVisits = [...visits];
      this.tileScale = resolveTileScale(visits.reduce((max, n) => Math.max(max, n), 0));
      this.tileCtx.clearRect(0, 0, this.size.width, this.size.height);
      for (let i = 0; i < visits.length; i += 1) {
        this.paintTile(this.tileCtx, i, beatColors[i]);
      }
    }
    // Repaints only tiles whose count changed, unless the scale moved, which resizes every tile.
    syncTiles() {
      if (!this.tileCtx || !this.data || !this.visible) {
        return;
      }
      const { beatVisits: visits, beatColors } = this.data;
      const changed = [];
      let maxVisits = 0;
      for (let i = 0; i < visits.length; i += 1) {
        maxVisits = Math.max(maxVisits, visits[i]);
        if (visits[i] !== this.paintedVisits[i]) {
          changed.push(i);
        }
      }
      if (resolveTileScale(maxVisits) !== this.tileScale) {
        this.drawTiles();
        return;
      }
      for (const index of changed) {
        if (visits[index] < this.paintedVisits[index]) {
          this.eraseTile(this.tileCtx, index);
        }
        this.paintTile(this.tileCtx, index, beatColors[index]);
        this.paintedVisits[index] = visits[index];
      }
    }
    tileLevel(index) {
      var _a, _b;
      const visits = (_b = (_a = this.data) == null ? void 0 : _a.beatVisits[index]) != null ? _b : 0;
      if (visits === 0) {
        return 0;
      }
      return (visits + TILE_BASE_STEPS) * this.tileScale / TILE_MAX_STEPS;
    }
    tileHeight(level) {
      return Math.min(this.size.width, this.size.height) * TILE_MAX_HEIGHT_RATIO * level;
    }
    paintTile(ctx, index, color) {
      this.strokeTile(ctx, index, this.tileHeight(this.tileLevel(index)), color);
    }
    // A tile that shrinks has to be removed first, since painting only covers its new length.
    eraseTile(ctx, index) {
      ctx.globalCompositeOperation = "destination-out";
      this.strokeTile(ctx, index, this.tileHeight(1), "#000");
      ctx.globalCompositeOperation = "source-over";
    }
    // Tiles span at least the beat dot's diameter, centered on the ring, or their own width when
    // wider. Round caps extend past the line ends, so the line is inset to stay within that span.
    strokeTile(ctx, index, height, color, minWidthPx = 0) {
      const count = this.positions.length;
      const slot = Math.PI * 2 / count;
      const angle = index / count * Math.PI * 2 - Math.PI / 2;
      const radius = Math.min(this.size.width, this.size.height) * CLASSIC_RADIUS_RATIO;
      const width = Math.min(
        Math.max(slot * radius, minWidthPx),
        Math.min(this.size.width, this.size.height) * TILE_MAX_WIDTH_RATIO
      );
      const cap = width / 2;
      const start = Math.min(radius, radius - BEAT_DOT_RADIUS_PX + cap);
      const end = Math.max(
        start + TILE_MIN_LINE_LENGTH_PX,
        radius + Math.max(height, BEAT_DOT_RADIUS_PX) - cap
      );
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(
        this.center.x + Math.cos(angle) * start,
        this.center.y + Math.sin(angle) * start
      );
      ctx.lineTo(
        this.center.x + Math.cos(angle) * end,
        this.center.y + Math.sin(angle) * end
      );
      ctx.stroke();
      ctx.lineCap = "butt";
    }
    // Marks the current or hovered beat on the overlay, so the tile layer only changes on visits.
    drawTileMarker(index, color) {
      this.strokeTile(
        this.overlayCtx,
        index,
        this.tileHeight(1),
        color,
        TILE_MARKER_MIN_WIDTH_PX
      );
    }
    // The band runs from the beat ring to full tile height, so short tiles stay easy to hit.
    tileIndexAt(x, y) {
      const count = this.positions.length;
      if (count === 0) {
        return null;
      }
      const radius = Math.min(this.size.width, this.size.height) * CLASSIC_RADIUS_RATIO;
      const distance = Math.hypot(x - this.center.x, y - this.center.y);
      if (distance < radius - BEAT_SELECT_RADIUS_PX || distance > radius + this.tileHeight(1)) {
        return null;
      }
      const turn = (Math.atan2(y - this.center.y, x - this.center.x) + Math.PI / 2) / (Math.PI * 2);
      return Math.round((turn + 1) * count) % count;
    }
    beatIndexAt(x, y) {
      if (this.tileCanvas) {
        return this.tileIndexAt(x, y);
      }
      let bestIndex = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.positions.length; i += 1) {
        const p = this.positions[i];
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestDist) {
          bestDist = d;
          bestIndex = i;
        }
      }
      return bestDist <= BEAT_SELECT_RADIUS_PX ? bestIndex : null;
    }
    drawBeatCursor(point, color) {
      this.overlayCtx.fillStyle = color;
      this.overlayCtx.beginPath();
      this.overlayCtx.arc(point.x, point.y, BEAT_CURSOR_RADIUS_PX, 0, Math.PI * 2);
      this.overlayCtx.fill();
    }
    drawOverlay() {
      const { width, height } = this.size;
      this.cancelOverlayAnimation();
      this.overlayCtx.clearRect(0, 0, width, height);
      if (!this.data || !this.visible) {
        return;
      }
      if (this.selectedEdge && !this.selectedEdge.deleted) {
        this.drawEdge(
          this.overlayCtx,
          this.selectedEdge,
          this.theme.edgeSelected,
          2.5
        );
      }
      if (this.anchorEdit) {
        this.drawAnchorEditor(this.anchorEdit);
      }
      if (this.hoveredBeat !== null) {
        for (const edge of this.data.beats[this.hoveredBeat].neighbors) {
          if (!edge.deleted) {
            this.drawEdge(
              this.overlayCtx,
              edge,
              this.theme.beatHighlight,
              HOVER_BRANCH_LINE_WIDTH_PX
            );
          }
        }
        const hoverColor = this.resolveBeatHighlightColor(BEAT_HOVER_ALPHA);
        if (this.tileCanvas) {
          this.drawTileMarker(this.hoveredBeat, hoverColor);
        } else {
          this.drawBeatCursor(this.positions[this.hoveredBeat], hoverColor);
        }
      }
      if (this.currentIndex < 0) {
        return;
      }
      const current = this.positions[this.currentIndex];
      if (current && this.tileCanvas) {
        this.drawTileMarker(this.currentIndex, this.theme.beatHighlight);
      } else if (current) {
        this.drawBeatCursor(current, this.theme.beatHighlight);
      }
      if (this.jumpLine) {
        const age = performance.now() - this.jumpLine.at;
        const step = Math.floor(age * JUMP_FADE_STEPS / JUMP_FADE_MS);
        if (step < JUMP_FADE_STEPS) {
          const from = this.positions[this.jumpLine.from];
          const to = this.positions[this.jumpLine.to];
          if (from && to) {
            const jumpColor = this.jumpFadeColors[step];
            if (this.jumpLine.control) {
              this.drawBentLineWithControl(
                this.overlayCtx,
                from,
                to,
                this.jumpLine.control,
                jumpColor,
                2
              );
            } else {
              this.overlayCtx.strokeStyle = jumpColor;
              this.overlayCtx.lineWidth = 2;
              this.overlayCtx.beginPath();
              this.overlayCtx.moveTo(from.x, from.y);
              this.overlayCtx.lineTo(to.x, to.y);
              this.overlayCtx.stroke();
            }
          }
          this.requestOverlayAnimation((step + 1) * JUMP_FADE_MS / JUMP_FADE_STEPS - age);
        } else {
          this.jumpLine = null;
        }
      }
    }
    // Redraws the overlay at the next fade step boundary.
    requestOverlayAnimation(delayMs) {
      this.overlayTimerId = browserWindow.setTimeout(() => {
        this.overlayTimerId = null;
        this.drawOverlay();
      }, Math.ceil(delayMs));
    }
    cancelOverlayAnimation() {
      if (this.overlayTimerId === null) {
        return;
      }
      browserWindow.clearTimeout(this.overlayTimerId);
      this.overlayTimerId = null;
    }
    resolveBeatHighlightColor(alpha) {
      if (this.theme.beatHighlightRgb) {
        const { r, g, b } = this.theme.beatHighlightRgb;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
      return this.theme.beatHighlight;
    }
    drawAnchorEditor(state) {
      var _a;
      const from = this.positions[state.src];
      const to = this.positions[state.dest];
      if (!from || !to) {
        return;
      }
      const ctx = this.overlayCtx;
      const beats = (_a = this.data) == null ? void 0 : _a.beats;
      const lineColor = (beats == null ? void 0 : beats[state.src]) && beats[state.dest] ? ANCHOR_MATCH_COLORS[beatPairMatch(beats[state.src], beats[state.dest]).quality] : ANCHOR_HIGHLIGHT_COLOR;
      const geometry = this.resolveEdgeGeometry(null, from, to, state.src, state.dest);
      if (geometry.bend && geometry.control) {
        this.drawBentLineWithControl(ctx, from, to, geometry.control, lineColor, 3);
      } else {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
      const tail = geometry.control ? { x: geometry.control[0], y: geometry.control[1] } : from;
      const angle = Math.atan2(to.y - tail.y, to.x - tail.x);
      const tipX = to.x - Math.cos(angle) * (ANCHOR_HANDLE_RADIUS_PX + 1);
      const tipY = to.y - Math.sin(angle) * (ANCHOR_HANDLE_RADIUS_PX + 1);
      ctx.fillStyle = lineColor;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      for (const side of [-1, 1]) {
        ctx.lineTo(
          tipX - Math.cos(angle + side * 0.45) * ANCHOR_ARROW_LENGTH_PX,
          tipY - Math.sin(angle + side * 0.45) * ANCHOR_ARROW_LENGTH_PX
        );
      }
      ctx.fill();
      const ends = [
        ["src", from, ANCHOR_HIGHLIGHT_COLOR],
        ["dest", to, this.theme.beatHighlight]
      ];
      for (const [end, point, color] of ends) {
        if (end === state.active) {
          ctx.strokeStyle = this.theme.beatHighlight;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(point.x, point.y, ANCHOR_ACTIVE_RING_RADIUS_PX, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = color;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(point.x, point.y, ANCHOR_HANDLE_RADIUS_PX, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    pointerPosition(event) {
      const rect = this.overlayCanvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }
    anchorHandleAt(point, pointerType) {
      if (!this.anchorEdit) {
        return null;
      }
      const radius = pointerType === "mouse" ? ANCHOR_HANDLE_HIT_MOUSE_PX : ANCHOR_HANDLE_HIT_TOUCH_PX;
      let best = null;
      let bestDist = radius;
      for (const end of ["src", "dest"]) {
        const p = this.positions[this.anchorEdit[end]];
        const d = p ? Math.hypot(p.x - point.x, p.y - point.y) : Infinity;
        if (d <= bestDist) {
          bestDist = d;
          best = end;
        }
      }
      return best;
    }
    // Snaps to the nearest beat with no radius limit, so a drag never loses its handle.
    nearestBeatIndex(point) {
      let bestIndex = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.positions.length; i += 1) {
        const p = this.positions[i];
        const d = Math.hypot(p.x - point.x, p.y - point.y);
        if (d < bestDist) {
          bestDist = d;
          bestIndex = i;
        }
      }
      return bestIndex;
    }
    releaseAnchorPointer(pointerId) {
      try {
        this.overlayCanvas.releasePointerCapture(pointerId);
      } catch (e) {
      }
    }
    cancelAnchorDrag() {
      var _a;
      if (!this.anchorDrag) {
        return;
      }
      const origin = this.anchorDrag.origin;
      this.anchorDrag = null;
      this.anchorEdit = __spreadValues({}, origin);
      this.overlayCanvas.style.cursor = "";
      this.drawOverlay();
      (_a = this.onAnchorEditChange) == null ? void 0 : _a.call(this, __spreadValues({}, origin));
    }
    moveAnchorDrag(event) {
      var _a;
      const state = this.anchorEdit;
      if (!state || !this.data) {
        return;
      }
      const index = this.nearestBeatIndex(this.pointerPosition(event));
      if (index === null) {
        return;
      }
      const next = moveCustomAnchorEnd(this.data.beats.length, state, state.active, index);
      if (next.src === state.src && next.dest === state.dest) {
        return;
      }
      this.anchorEdit = __spreadProps(__spreadValues({}, next), { active: state.active });
      this.drawOverlay();
      (_a = this.onAnchorEditChange) == null ? void 0 : _a.call(this, __spreadValues({}, this.anchorEdit));
    }
    clearHoveredBeat() {
      this.hoveredBeat = null;
      this.overlayCanvas.style.cursor = "";
    }
    setHoveredBeat(index) {
      if (index === this.hoveredBeat) {
        return;
      }
      this.hoveredBeat = index;
      this.overlayCanvas.style.cursor = index === null ? "" : "pointer";
      this.drawOverlay();
    }
    drawEdge(ctx, edge, color, lineWidth) {
      const from = this.positions[edge.src.which];
      const to = this.positions[edge.dest.which];
      if (!from || !to) {
        return;
      }
      const geometry = this.getEdgeGeometry(edge);
      if ((geometry == null ? void 0 : geometry.bend) && geometry.control) {
        this.drawBentLineWithControl(ctx, from, to, geometry.control, color, lineWidth);
        return;
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    getEdgeGeometry(edge) {
      const cached = this.edgeGeometry.get(edge);
      if (cached) {
        return cached;
      }
      const from = this.positions[edge.src.which];
      const to = this.positions[edge.dest.which];
      if (!from || !to) {
        return null;
      }
      const next = this.resolveEdgeGeometry(
        edge,
        from,
        to,
        edge.src.which,
        edge.dest.which
      );
      this.edgeGeometry.set(edge, next);
      return next;
    }
    resolveEdgeGeometry(edge, from, to, fromIndex, toIndex) {
      if (!this.data) {
        return { bend: false, control: null };
      }
      if (this.edgeControlPointResolver) {
        return {
          bend: true,
          control: this.edgeControlPointResolver({
            edge,
            from,
            to,
            fromIndex,
            toIndex,
            data: this.data,
            center: this.center
          })
        };
      }
      const bend = this.shouldBendEdge(from, to, fromIndex, toIndex);
      return {
        bend,
        control: bend ? this.getBendControlPoint(from, to) : null
      };
    }
    // Control point of the jump line, or null for a straight line.
    resolveJumpControl(fromIndex, toIndex) {
      const from = this.positions[fromIndex];
      const to = this.positions[toIndex];
      return from && to ? this.resolveEdgeGeometry(null, from, to, fromIndex, toIndex).control : null;
    }
    shouldBendEdge(from, to, fromIndex, toIndex) {
      if (this.forceBendEdges) {
        return true;
      }
      if (fromIndex !== void 0 && toIndex !== void 0) {
        const min = Math.min(fromIndex, toIndex);
        const max = Math.max(fromIndex, toIndex);
        const key = `${min}:${max}`;
        const cached = this.bendCache.get(key);
        if (cached !== void 0) {
          return cached;
        }
        const computed = this.computeShouldBend(from, to);
        this.bendCache.set(key, computed);
        return computed;
      }
      return this.computeShouldBend(from, to);
    }
    computeShouldBend(from, to) {
      const step = Math.max(1, Math.ceil(this.positions.length / MAX_EDGE_SAMPLES));
      for (let i = 0; i < this.positions.length; i += step) {
        const p = this.positions[i];
        if (!p) {
          continue;
        }
        if (p.x === from.x && p.y === from.y || p.x === to.x && p.y === to.y) {
          continue;
        }
        const dist = distanceToSegment(p.x, p.y, from.x, from.y, to.x, to.y);
        if (dist <= BEAT_AVOID_RADIUS_PX) {
          return true;
        }
      }
      return false;
    }
    drawBentLineWithControl(ctx, from, to, control, color, lineWidth) {
      const [cx, cy] = control;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(cx, cy, to.x, to.y);
      ctx.stroke();
    }
    getBendControlPoint(from, to) {
      const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      const dirX = this.center.x - mid.x;
      const dirY = this.center.y - mid.y;
      const dirLen = Math.hypot(dirX, dirY);
      if (dirLen === 0) {
        return [mid.x, mid.y];
      }
      const normX = dirX / dirLen;
      const normY = dirY / dirLen;
      const centerDist = Math.hypot(this.center.x - mid.x, this.center.y - mid.y);
      return [
        mid.x + normX * (centerDist * 0.5),
        mid.y + normY * (centerDist * 0.5)
      ];
    }
  };
  function resolveTileScale(maxVisits) {
    let scale = 1;
    while ((maxVisits + TILE_BASE_STEPS) * scale > TILE_MAX_STEPS) {
      scale /= 2;
    }
    return scale;
  }
  function createArcDiagramPositioner() {
    return (data, width, height) => {
      const count = data.beats.length;
      const paddingX = 30;
      const timelineY = height * 0.5;
      const span = Math.max(0, width - paddingX * 2);
      if (count <= 0) {
        return [];
      }
      if (count === 1) {
        return [{ x: width / 2, y: timelineY }];
      }
      return Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        return {
          x: paddingX + span * t,
          y: timelineY
        };
      });
    };
  }
  function createArcDiagramControlPointResolver() {
    return ({ edge, from, to, fromIndex, toIndex, center }) => {
      const midX = (from.x + to.x) / 2;
      const baseY = (from.y + to.y) / 2;
      const span = Math.abs(to.x - from.x);
      const forward = edge !== null ? edge.dest.which >= edge.src.which : toIndex >= fromIndex;
      const direction = forward ? -1 : 1;
      const canvasHeight = center.y * 2;
      const availableLift = direction < 0 ? baseY + 100 : canvasHeight - baseY + 100;
      const maxLift = Math.max(4, availableLift);
      const minLift = Math.min(24, maxLift);
      const desiredLift = Math.max(minLift, span * 1.25);
      const lift = Math.min(maxLift, desiredLift);
      return [midX, baseY + direction * lift];
    };
  }
  function createGridPositioner() {
    return (data, width, height) => {
      var _a, _b, _c, _d, _e;
      const count = data.beats.length;
      let beatsPerBar = 4;
      if (count > 0) {
        const counts = /* @__PURE__ */ new Map();
        let totalParents = 0;
        const seenParents = /* @__PURE__ */ new Set();
        for (const beat of data.beats) {
          const parent = beat.parent;
          if (!(parent == null ? void 0 : parent.children)) {
            continue;
          }
          if (!seenParents.has(parent)) {
            seenParents.add(parent);
            const length = Math.max(1, parent.children.length);
            counts.set(length, ((_a = counts.get(length)) != null ? _a : 0) + 1);
            totalParents += 1;
          }
        }
        if (counts.size > 0) {
          let best = beatsPerBar;
          let bestCount = -1;
          for (const [size, value] of counts.entries()) {
            if (value > bestCount) {
              bestCount = value;
              best = size;
            }
          }
          beatsPerBar = best;
        }
        if (totalParents === 0) {
          beatsPerBar = 4;
        }
      }
      const bars = [];
      const barIndex = /* @__PURE__ */ new Map();
      for (const beat of data.beats) {
        const parent = (_b = beat.parent) != null ? _b : null;
        if (parent && !barIndex.has(parent)) {
          barIndex.set(parent, bars.length);
          bars.push({ bar: parent, section: (_c = parent.parent) != null ? _c : null });
        }
      }
      if (bars.length === 0) {
        const totalBars2 = Math.max(
          1,
          Math.ceil(count / Math.max(1, beatsPerBar))
        );
        for (let i = 0; i < totalBars2; i += 1) {
          bars.push({ bar: null, section: null });
        }
      }
      const totalBars = Math.max(1, bars.length);
      const targetBarsPerRow = Math.max(1, Math.ceil(Math.sqrt(totalBars)));
      const rowBars = [];
      if (bars.some((entry) => entry.section)) {
        let currentSection = (_e = (_d = bars[0]) == null ? void 0 : _d.section) != null ? _e : null;
        let sectionBars = 0;
        const pushSectionRows = () => {
          if (sectionBars <= 0) {
            return;
          }
          let remaining = sectionBars;
          while (remaining > 0) {
            const chunk = Math.min(remaining, targetBarsPerRow);
            rowBars.push(chunk);
            remaining -= chunk;
          }
        };
        for (const entry of bars) {
          if (entry.section !== currentSection) {
            pushSectionRows();
            currentSection = entry.section;
            sectionBars = 0;
          }
          sectionBars += 1;
        }
        pushSectionRows();
      } else {
        let remaining = totalBars;
        while (remaining > 0) {
          const chunk = Math.min(remaining, targetBarsPerRow);
          rowBars.push(chunk);
          remaining -= chunk;
        }
      }
      const rows = Math.max(1, rowBars.length);
      const paddingX = 28;
      const verticalPad = Math.max(18, Math.min(36, height * 0.08));
      const paddingTop = verticalPad;
      const paddingBottom = verticalPad;
      const gridW = width - paddingX * 2;
      const gridH = height - paddingTop - paddingBottom;
      const safeRatio = (index, max) => max <= 1 ? 0.5 : index / (max - 1);
      const rowStartBar = [];
      let running = 0;
      for (const barsInRow of rowBars) {
        rowStartBar.push(running);
        running += barsInRow;
      }
      return Array.from({ length: count }, (_, i) => {
        var _a2, _b2, _c2, _d2, _e2, _f;
        const beat = data.beats[i];
        const parent = (_a2 = beat.parent) != null ? _a2 : null;
        const barIdx = parent ? (_b2 = barIndex.get(parent)) != null ? _b2 : 0 : Math.floor(i / beatsPerBar);
        let rowIndex = 0;
        for (let r = 0; r < rowBars.length; r += 1) {
          const start = (_c2 = rowStartBar[r]) != null ? _c2 : 0;
          const end = start + rowBars[r];
          if (barIdx >= start && barIdx < end) {
            rowIndex = r;
            break;
          }
        }
        const barsInRow = (_d2 = rowBars[rowIndex]) != null ? _d2 : 1;
        const rowBarOffset = Math.max(0, barIdx - ((_e2 = rowStartBar[rowIndex]) != null ? _e2 : 0));
        let beatInBar = (_f = beat.indexInParent) != null ? _f : -1;
        if (beatInBar < 0 && (parent == null ? void 0 : parent.children)) {
          beatInBar = parent.children.indexOf(beat);
        }
        if (beatInBar < 0) {
          beatInBar = i % Math.max(1, beatsPerBar);
        }
        const cols = Math.max(1, beatsPerBar * barsInRow);
        const col = Math.min(cols - 1, rowBarOffset * beatsPerBar + beatInBar);
        return {
          x: paddingX + safeRatio(col, cols) * gridW,
          y: paddingTop + safeRatio(rowIndex, rows) * gridH
        };
      });
    };
  }
  function createWavePositioner() {
    return (data, width, height) => {
      const count = data.beats.length;
      const padding = 28;
      const amp = Math.min(Math.max(0, height * 0.42), Math.max(0, height / 2 - 18));
      const center = height / 2;
      const span = width - padding * 2;
      const waveTurns = 3;
      return Array.from({ length: count }, (_, i) => {
        const t = i / Math.max(1, count - 1);
        return {
          x: padding + span * t,
          y: center + Math.sin(t * Math.PI * 2 * waveTurns) * amp
        };
      });
    };
  }
  function createInfinitePositioner() {
    return (data, width, height) => {
      const count = data.beats.length;
      const cx = width / 2;
      const cy = height / 2;
      const ampX = width * 0.4;
      const ampY = Math.min(Math.max(0, height * 0.42), Math.max(0, height / 2 - 18));
      return Array.from({ length: count }, (_, i) => {
        const t = i / count * Math.PI * 2;
        return {
          x: cx + Math.sin(t) * ampX,
          y: cy + Math.sin(t * 2) * ampY
        };
      });
    };
  }
  function createGalaxyPositioner() {
    return (data, width, height) => {
      const count = data.beats.length;
      const cx = width / 2;
      const cy = height / 2;
      const maxRadius = Math.min(width, height) * 0.49;
      const minRadius = Math.min(width, height) * 0.08;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      return Array.from({ length: count }, (_, i) => {
        const t = i / Math.max(1, count - 1);
        const angle = i * goldenAngle;
        const radius = minRadius + (maxRadius - minRadius) * Math.sqrt(t);
        const wobble = 0.06 * Math.sin(i * 12.9898) + 0.04 * Math.cos(i * 4.1414);
        const r = radius * (1 + wobble);
        return {
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r
        };
      });
    };
  }
  function getDefaultVisualizationDefinitions() {
    return [
      {
        positioner: createArcDiagramPositioner(),
        options: {
          forceBendEdges: true,
          edgeControlPointResolver: createArcDiagramControlPointResolver()
        }
      },
      {
        positioner: JukeboxViz.createClassicPositioner(),
        options: { beatTiles: true }
      },
      { positioner: createGalaxyPositioner() },
      { positioner: createGridPositioner() },
      { positioner: createInfinitePositioner() },
      { positioner: createWavePositioner() }
    ];
  }
  var JukeboxViz = class {
    constructor(vizLayer, options) {
      __publicField(this, "vizLayer");
      __publicField(this, "definitions");
      __publicField(this, "enableInteraction");
      __publicField(this, "background");
      __publicField(this, "activeViz", null);
      __publicField(this, "activeIndex", 0);
      __publicField(this, "visible", true);
      __publicField(this, "data", null);
      __publicField(this, "selectedEdge", null);
      __publicField(this, "lastUpdate", null);
      __publicField(this, "anchorHighlightEnabled", false);
      __publicField(this, "onSelectHandler", null);
      __publicField(this, "onEdgeSelectHandler", null);
      __publicField(this, "anchorEdit", null);
      __publicField(this, "onAnchorEditChangeHandler", null);
      __publicField(this, "onAnchorEditCommitHandler", null);
      var _a, _b;
      this.vizLayer = vizLayer;
      this.enableInteraction = (_a = options == null ? void 0 : options.enableInteraction) != null ? _a : true;
      this.background = options == null ? void 0 : options.background;
      this.definitions = (options == null ? void 0 : options.positioners) ? options.positioners.map((positioner) => ({ positioner })) : getDefaultVisualizationDefinitions();
      const initialIndex = (_b = options == null ? void 0 : options.initialIndex) != null ? _b : 0;
      this.activeIndex = this.definitions[initialIndex] ? initialIndex : 0;
      this.mountActiveVisualization(this.activeIndex);
    }
    static createClassicPositioner() {
      return (data, width, height) => {
        const count = data.beats.length;
        const radius = Math.min(width, height) * CLASSIC_RADIUS_RATIO;
        const cx = width / 2;
        const cy = height / 2;
        return Array.from({ length: count }, (_, i) => {
          const angle = i / count * Math.PI * 2 - Math.PI / 2;
          return {
            x: cx + Math.cos(angle) * radius,
            y: cy + Math.sin(angle) * radius
          };
        });
      };
    }
    getCount() {
      return this.definitions.length;
    }
    createVisualization(index) {
      const definition = this.definitions[index];
      if (!definition) {
        return null;
      }
      const viz = new CanvasViz(this.vizLayer, definition.positioner, __spreadValues({
        enableInteraction: this.enableInteraction,
        background: this.background
      }, definition.options));
      viz.setAnchorHighlightEnabled(this.anchorHighlightEnabled);
      viz.setVisible(this.visible);
      if (this.onSelectHandler) {
        viz.setOnSelect(this.onSelectHandler);
      }
      if (this.onEdgeSelectHandler) {
        viz.setOnEdgeSelect(this.onEdgeSelectHandler);
      }
      if (this.data) {
        viz.setData(this.data);
      }
      if (this.selectedEdge) {
        viz.setSelectedEdge(this.selectedEdge);
      }
      viz.setOnAnchorEditChange((state) => {
        var _a;
        this.anchorEdit = state;
        (_a = this.onAnchorEditChangeHandler) == null ? void 0 : _a.call(this, state);
      });
      viz.setOnAnchorEditCommit((state) => {
        var _a;
        this.anchorEdit = state;
        (_a = this.onAnchorEditCommitHandler) == null ? void 0 : _a.call(this, state);
      });
      viz.setAnchorEdit(this.anchorEdit);
      if (this.lastUpdate) {
        viz.update(
          this.lastUpdate.index,
          this.lastUpdate.animate,
          this.lastUpdate.previousIndex
        );
      }
      return viz;
    }
    mountActiveVisualization(index) {
      var _a;
      if (this.activeViz) {
        this.activeViz.destroy();
        this.activeViz = null;
      }
      this.activeViz = this.createVisualization(index);
      (_a = this.activeViz) == null ? void 0 : _a.resizeNow();
    }
    setActiveIndex(index) {
      if (index < 0 || index >= this.definitions.length) {
        return;
      }
      if (this.activeViz && index === this.activeIndex) {
        this.activeViz.resizeNow();
        return;
      }
      this.activeIndex = index;
      this.mountActiveVisualization(index);
    }
    setVisible(visible) {
      var _a;
      this.visible = visible;
      (_a = this.activeViz) == null ? void 0 : _a.setVisible(visible);
    }
    setData(data) {
      var _a;
      this.data = data;
      (_a = this.activeViz) == null ? void 0 : _a.setData(data);
    }
    setAnchorHighlightEnabled(enabled) {
      var _a;
      this.anchorHighlightEnabled = enabled;
      (_a = this.activeViz) == null ? void 0 : _a.setAnchorHighlightEnabled(enabled);
    }
    refresh() {
      var _a;
      (_a = this.activeViz) == null ? void 0 : _a.refresh();
    }
    resizeNow() {
      var _a;
      (_a = this.activeViz) == null ? void 0 : _a.resizeNow();
    }
    resizeActive() {
      var _a;
      (_a = this.activeViz) == null ? void 0 : _a.resizeNow();
    }
    update(index, animate, previousIndex) {
      var _a;
      this.lastUpdate = { index, animate, previousIndex };
      (_a = this.activeViz) == null ? void 0 : _a.update(index, animate, previousIndex);
    }
    reset() {
      var _a;
      (_a = this.activeViz) == null ? void 0 : _a.reset();
    }
    destroy() {
      var _a;
      (_a = this.activeViz) == null ? void 0 : _a.destroy();
      this.activeViz = null;
      this.data = null;
      this.selectedEdge = null;
      this.lastUpdate = null;
      this.visible = false;
      this.activeIndex = 0;
      this.onSelectHandler = null;
      this.onEdgeSelectHandler = null;
      this.anchorEdit = null;
      this.onAnchorEditChangeHandler = null;
      this.onAnchorEditCommitHandler = null;
    }
    setOnSelect(handler) {
      var _a;
      this.onSelectHandler = handler;
      (_a = this.activeViz) == null ? void 0 : _a.setOnSelect(handler);
    }
    setOnAnchorEditChange(handler) {
      this.onAnchorEditChangeHandler = handler;
    }
    setOnAnchorEditCommit(handler) {
      this.onAnchorEditCommitHandler = handler;
    }
    setAnchorEdit(state) {
      var _a;
      this.anchorEdit = state;
      (_a = this.activeViz) == null ? void 0 : _a.setAnchorEdit(state);
    }
    setOnEdgeSelect(handler) {
      var _a;
      this.onEdgeSelectHandler = handler;
      (_a = this.activeViz) == null ? void 0 : _a.setOnEdgeSelect(handler);
    }
    setSelectedEdge(edge) {
      var _a;
      this.selectedEdge = edge;
      (_a = this.activeViz) == null ? void 0 : _a.setSelectedEdge(edge);
    }
    setSelectedEdgeActive(edge) {
      var _a;
      this.selectedEdge = edge;
      (_a = this.activeViz) == null ? void 0 : _a.setSelectedEdge(edge);
    }
  };
  function distanceToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (dx === 0 && dy === 0) {
      return Math.hypot(px - x1, py - y1);
    }
    const t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy);
    if (t <= 0) {
      return Math.hypot(px - x1, py - y1);
    }
    if (t >= 1) {
      return Math.hypot(px - x2, py - y2);
    }
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.hypot(px - projX, py - projY);
  }
  function distanceToQuadratic(point, start, control, end) {
    let closest = Infinity;
    const steps = 20;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const it = 1 - t;
      const qx = it * it * start.x + 2 * it * t * control.x + t * t * end.x;
      const qy = it * it * start.y + 2 * it * t * control.y + t * t * end.y;
      const d = Math.hypot(point.x - qx, point.y - qy);
      if (d < closest) {
        closest = d;
      }
    }
    return closest;
  }

  // work/native-jukebox/adapter.ts
  var browserDocument;
  var browserWindow;
  var browserStyles;
  function svgContext(surface) {
    let shapes = [];
    const strokes = /* @__PURE__ */ new Map();
    let erasePath = "";
    let path = "";
    let state = { fillStyle: "#fff", strokeStyle: "#fff", lineWidth: 1, lineCap: "butt", globalCompositeOperation: "source-over" };
    const saved = [];
    const coord = (n) => Math.round(n * 100) / 100;
    const point = (x, y) => `${coord(x)} ${coord(y)}`;
    function color(value) {
      const rgba = /^rgba\(([^,]+),([^,]+),([^,]+),([^)]+)\)$/.exec(value);
      if (!rgba) return value;
      return "#" + [Number(rgba[4]) * 255, ...rgba.slice(1, 4).map(Number)].map((n) => ("0" + Math.round(n).toString(16)).slice(-2)).join("");
    }
    const context = {
      beginPath() {
        path = "";
      },
      moveTo(x, y) {
        path += "M" + point(x, y);
      },
      lineTo(x, y) {
        path += "L" + point(x, y);
      },
      quadraticCurveTo(x, y, dx, dy) {
        path += "Q" + point(x, y) + " " + point(dx, dy);
      },
      arc(x, y, radius, start, end, reverse = false) {
        const at = (angle) => point(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
        const sweep = reverse ? 0 : 1;
        const r = coord(radius);
        path += (path ? "L" : "M") + at(start);
        if (Math.abs(end - start) >= 2 * Math.PI - 1e-4) {
          path += `A${r} ${r} 0 0 ${sweep} ${at(start + Math.PI)}A${r} ${r} 0 0 ${sweep} ${at(start)}`;
        } else {
          path += `A${r} ${r} 0 ${Math.abs(end - start) > Math.PI ? 1 : 0} ${sweep} ${at(end)}`;
        }
      },
      fill() {
        dirty = true;
        shapes.push({ path, fill: color(state.fillStyle), stroke: "transparent", width: 0, round: false });
      },
      stroke() {
        dirty = true;
        if (state.globalCompositeOperation === "destination-out") {
          erasePath = path;
          return;
        }
        const shape = { path, fill: "transparent", stroke: color(state.strokeStyle), width: state.lineWidth, round: state.lineCap === "round" };
        if (surface.tileLayer) {
          const key = path.split("L")[0];
          strokes.set(erasePath ? erasePath.split("L")[0] : key, shape);
          erasePath = "";
        } else shapes.push(shape);
      },
      fillRect(x, y, w, h) {
        dirty = true;
        const rectangle = `M${point(x, y)}h${w}v${h}h${-w}z`;
        shapes.push({ path: rectangle, fill: color(state.fillStyle), stroke: "transparent", width: 0, round: false });
      },
      clearRect() {
        dirty = true;
        shapes = [];
        strokes.clear();
        erasePath = "";
      },
      setTransform() {
      },
      save() {
        saved.push(Object.assign({}, state));
      },
      restore() {
        state = saved.pop() || state;
      }
    };
    for (const key of Object.keys(state)) {
      Object.defineProperty(context, key, {
        get() {
          return state[key];
        },
        set(value) {
          state[key] = value;
        }
      });
    }
    let dirty = false;
    surface.paint = () => {
      if (!dirty) return;
      dirty = false;
      const groups = /* @__PURE__ */ new Map();
      for (const shape of shapes.concat(Array.from(strokes.values()))) {
        const key = JSON.stringify([shape.fill, shape.stroke, shape.width, shape.round]);
        const group = groups.get(key);
        if (group) group.path += shape.path;
        else groups.set(key, Object.assign({}, shape));
      }
      surface.paths = Array.from(groups.values());
    };
    return context;
  }
  function create(container, canvases, timer, theme) {
    const surfaces = canvases.map((canvas) => ({
      style: {},
      getContext: () => svgContext(canvas),
      remove() {
      }
    }));
    let nextCanvas = 0;
    browserDocument = { createElement: () => surfaces[nextCanvas++] };
    browserWindow = {
      devicePixelRatio: 1,
      setTimeout(callback, milliseconds) {
        timer.callback = callback;
        timer.interval = milliseconds;
        timer.restart();
        return 1;
      },
      clearTimeout() {
        timer.stop();
      }
    };
    browserStyles = () => ({ getPropertyValue: (key) => theme[key] || "" });
    return new JukeboxViz({
      append() {
      },
      getBoundingClientRect: () => ({ width: container.width, height: container.height })
    }, { initialIndex: 1, enableInteraction: false });
  }
  function visualizationData(graph, accent) {
    var _a, _b, _c;
    const beats = graph.beats.map(([start, duration], which) => ({ start, duration, which, neighbors: [] }));
    const edges = [];
    graph.beats.forEach((row, index) => {
      for (const destination of row[2]) {
        const edge = { id: edges.length, src: beats[index], dest: beats[destination - 1], distance: 0, deleted: false };
        edges.push(edge);
        beats[index].neighbors.push(edge);
      }
    });
    return {
      beats,
      edges,
      beatVisits: beats.map(() => 0),
      beatColors: graph.colors || beats.map(() => accent),
      anchorEdgeId: (_c = (_b = (_a = beats[graph.anchor - 1]) == null ? void 0 : _a.neighbors[0]) == null ? void 0 : _b.id) != null ? _c : null,
      userAnchorEdgeId: null,
      lastBranchPoint: graph.anchor - 1
    };
  }
  return __toCommonJS(adapter_exports);
})();
return Classic; }
