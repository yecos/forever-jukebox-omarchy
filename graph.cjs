"use strict";

// packages/shared/src/engine/omarchy-entry.ts
var import_node_fs = require("node:fs");

// packages/shared/src/engine/analysis.ts
function isObject(value) {
  return typeof value === "object" && value !== null;
}
function assertObject(value, path) {
  if (!isObject(value)) {
    throw new Error(`Expected object at ${path}`);
  }
  return value;
}
function assertNumber(value, path) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new TypeError(`Expected number at ${path}`);
  }
  return value;
}
function assertArray(value, path) {
  if (!Array.isArray(value)) {
    throw new TypeError(`Expected array at ${path}`);
  }
  return value;
}
function parseNumberArray(value, path, minLength) {
  const arr = assertArray(value, path);
  if (arr.length < minLength) {
    throw new Error(`Expected ${minLength}+ numbers at ${path}`);
  }
  return arr.map((item, idx) => assertNumber(item, `${path}[${idx}]`));
}
function parseQuantumList(value, path) {
  const list = assertArray(value, path);
  return list.map((item, idx) => {
    const obj = assertObject(item, `${path}[${idx}]`);
    const start = assertNumber(obj.start, `${path}[${idx}].start`);
    const duration = assertNumber(obj.duration, `${path}[${idx}].duration`);
    const confidence = obj.confidence === void 0 ? void 0 : assertNumber(obj.confidence, `${path}[${idx}].confidence`);
    return {
      start,
      duration,
      confidence,
      which: idx,
      prev: null,
      next: null,
      overlappingSegments: [],
      neighbors: [],
      allNeighbors: []
    };
  });
}
function parseSegments(value, path) {
  const list = assertArray(value, path);
  return list.map((item, idx) => {
    const obj = assertObject(item, `${path}[${idx}]`);
    return {
      start: assertNumber(obj.start, `${path}[${idx}].start`),
      duration: assertNumber(obj.duration, `${path}[${idx}].duration`),
      confidence: assertNumber(obj.confidence, `${path}[${idx}].confidence`),
      loudness_start: assertNumber(
        obj.loudness_start,
        `${path}[${idx}].loudness_start`
      ),
      loudness_max: assertNumber(
        obj.loudness_max,
        `${path}[${idx}].loudness_max`
      ),
      loudness_max_time: assertNumber(
        obj.loudness_max_time,
        `${path}[${idx}].loudness_max_time`
      ),
      pitches: parseNumberArray(obj.pitches, `${path}[${idx}].pitches`, 12),
      timbre: parseNumberArray(obj.timbre, `${path}[${idx}].timbre`, 12),
      which: idx
    };
  });
}
function parseTrackMeta(value) {
  if (!isObject(value)) {
    return void 0;
  }
  const meta = {};
  if (value.duration !== void 0) {
    meta.duration = assertNumber(value.duration, "track.duration");
  }
  if (value.tempo !== void 0) {
    meta.tempo = assertNumber(value.tempo, "track.tempo");
  }
  if (value.time_signature !== void 0) {
    meta.time_signature = assertNumber(
      value.time_signature,
      "track.time_signature"
    );
  }
  if (value.title !== void 0) {
    meta.title = String(value.title);
  }
  if (value.artist !== void 0) {
    meta.artist = String(value.artist);
  }
  return meta;
}
function resolveAnalysisRoot(data) {
  if (isObject(data.analysis) && data.analysis.beats) {
    return data.analysis;
  }
  return data;
}
function parseAnalysis(input) {
  const data = assertObject(input, "analysis");
  const root = resolveAnalysisRoot(data);
  const sections = parseQuantumList(root.sections, "sections");
  const bars = parseQuantumList(root.bars, "bars");
  const beats = parseQuantumList(root.beats, "beats");
  const tatums = parseQuantumList(root.tatums, "tatums");
  const segments = parseSegments(root.segments, "segments");
  return {
    sections,
    bars,
    beats,
    tatums,
    segments,
    track: parseTrackMeta(data.track)
  };
}
function linkNeighbors(list) {
  for (let i = 0; i < list.length; i += 1) {
    const q = list[i];
    q.which = i;
    q.prev = i > 0 ? list[i - 1] : null;
    q.next = i < list.length - 1 ? list[i + 1] : null;
  }
}
function connectQuanta(parentList, childList) {
  let last = 0;
  for (const parent of parentList) {
    parent.children = [];
    for (let j = last; j < childList.length; j += 1) {
      const child = childList[j];
      if (child.start >= parent.start && child.start < parent.start + parent.duration) {
        child.parent = parent;
        child.indexInParent = parent.children.length;
        parent.children.push(child);
        last = j;
      } else if (child.start > parent.start) {
        break;
      }
    }
  }
}
function connectFirstOverlappingSegment(quanta, segments) {
  let last = 0;
  for (const q of quanta) {
    for (let j = last; j < segments.length; j += 1) {
      const seg = segments[j];
      if (seg.start >= q.start) {
        q.oseg = seg;
        last = j;
        break;
      }
    }
  }
}
function connectAllOverlappingSegments(quanta, segments) {
  let last = 0;
  for (const q of quanta) {
    q.overlappingSegments = [];
    for (let j = last; j < segments.length; j += 1) {
      const seg = segments[j];
      if (seg.start + seg.duration < q.start) {
        continue;
      }
      if (seg.start > q.start + q.duration) {
        break;
      }
      last = j;
      q.overlappingSegments.push(seg);
    }
  }
}
function normalizeAnalysis(input) {
  const analysis2 = parseAnalysis(input);
  const { sections, bars, beats, tatums, segments } = analysis2;
  linkNeighbors(sections);
  linkNeighbors(bars);
  linkNeighbors(beats);
  linkNeighbors(tatums);
  connectQuanta(sections, bars);
  connectQuanta(bars, beats);
  connectQuanta(beats, tatums);
  connectFirstOverlappingSegment(bars, segments);
  connectFirstOverlappingSegment(beats, segments);
  connectFirstOverlappingSegment(tatums, segments);
  connectAllOverlappingSegments(bars, segments);
  connectAllOverlappingSegments(beats, segments);
  connectAllOverlappingSegments(tatums, segments);
  return analysis2;
}

// packages/shared/src/engine/graph.ts
var TIMBRE_WEIGHT = 1;
var PITCH_WEIGHT = 10;
var LOUD_START_WEIGHT = 1;
var LOUD_MAX_WEIGHT = 1;
var DURATION_WEIGHT = 100;
var CONFIDENCE_WEIGHT = 1;
var DEFAULT_MIN_LONG_BRANCH_PERCENT = 20;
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
function calculateNearestNeighborsForQuantum(quanta, maxNeighbors, maxThreshold, q1, allEdges) {
  const edges = [];
  if (q1.overlappingSegments.length === 0) {
    q1.allNeighbors = [];
    return;
  }
  for (let i = 0; i < quanta.length; i += 1) {
    if (i === q1.which) {
      continue;
    }
    const q2 = quanta[i];
    const totalDistance = beatPairDistance(q1, q2);
    if (totalDistance < maxThreshold) {
      edges.push({
        id: -1,
        src: q1,
        dest: q2,
        distance: totalDistance,
        deleted: false
      });
    }
  }
  edges.sort((a, b) => a.distance - b.distance);
  q1.allNeighbors = [];
  for (let i = 0; i < maxNeighbors && i < edges.length; i += 1) {
    const edge = edges[i];
    edge.id = allEdges.length;
    allEdges.push(edge);
    q1.allNeighbors.push(edge);
  }
}
function precalculateNearestNeighbors(quanta, maxNeighbors, maxThreshold, allEdges) {
  if (quanta.length === 0) {
    return;
  }
  if (quanta[0].allNeighbors.length > 0) {
    allEdges.length = 0;
    for (const q of quanta) {
      for (const edge of q.allNeighbors) {
        allEdges.push(edge);
      }
    }
    return;
  }
  allEdges.length = 0;
  for (const q of quanta) {
    calculateNearestNeighborsForQuantum(
      quanta,
      maxNeighbors,
      maxThreshold,
      q,
      allEdges
    );
  }
}
function extractNearestNeighbors(q, maxThreshold, config) {
  const neighbors = [];
  for (const neighbor of q.allNeighbors) {
    if (neighbor.deleted) {
      continue;
    }
    if (config.justBackwards && neighbor.dest.which > q.which) {
      continue;
    }
    if (config.justLongBranches && Math.abs(neighbor.dest.which - q.which) < config.minLongBranch) {
      continue;
    }
    if (neighbor.distance <= maxThreshold) {
      neighbors.push(neighbor);
    }
  }
  return neighbors;
}
function collectNearestNeighbors(quanta, maxThreshold, config) {
  let branchingCount = 0;
  for (const q of quanta) {
    q.neighbors = extractNearestNeighbors(q, maxThreshold, config);
    if (q.neighbors.length > 0) {
      branchingCount += 1;
    }
  }
  return branchingCount;
}
function longestBackwardBranch(quanta) {
  let longest = 0;
  for (let i = 0; i < quanta.length; i += 1) {
    const q = quanta[i];
    for (const neighbor of q.neighbors) {
      const delta = i - neighbor.dest.which;
      if (delta > longest) {
        longest = delta;
      }
    }
  }
  return longest * 100 / quanta.length;
}
function calculateEarliestReachableByBeat(quanta) {
  const earliest = /* @__PURE__ */ new Map();
  for (const q of quanta) {
    earliest.set(q.which, q.which);
  }
  const maxIter = quanta.length;
  for (let iter = 0; iter < maxIter; iter += 1) {
    let changed = false;
    for (let i = quanta.length - 1; i >= 0; i -= 1) {
      const q = quanta[i];
      const current = earliest.get(q.which) ?? q.which;
      let best = current;
      if (q.next) {
        best = Math.min(best, earliest.get(q.next.which) ?? q.next.which);
      }
      for (const neighbor of q.neighbors) {
        best = Math.min(
          best,
          earliest.get(neighbor.dest.which) ?? neighbor.dest.which
        );
      }
      if (best < current) {
        earliest.set(q.which, best);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }
  return earliest;
}
function resolveEarlyTargetBeat(quanta, fallbackPct) {
  const fallbackBeat = Math.floor(quanta.length * fallbackPct / 100);
  const lateHintCapBeat = Math.floor(quanta.length * 0.55);
  const lateSourceStart = Math.floor(quanta.length * 0.66);
  let firstBackwardDestination = Number.POSITIVE_INFINITY;
  let firstLateBackwardDestination = Number.POSITIVE_INFINITY;
  for (const q of quanta) {
    for (const neighbor of q.neighbors) {
      if (neighbor.dest.which < q.which && neighbor.dest.which < firstBackwardDestination) {
        firstBackwardDestination = neighbor.dest.which;
      }
      if (q.which >= lateSourceStart && neighbor.dest.which < q.which && neighbor.dest.which < firstLateBackwardDestination) {
        firstLateBackwardDestination = neighbor.dest.which;
      }
    }
  }
  if (!Number.isFinite(firstBackwardDestination) && !Number.isFinite(firstLateBackwardDestination)) {
    return fallbackBeat;
  }
  const boundedLateHint = Number.isFinite(firstLateBackwardDestination) ? Math.min(firstLateBackwardDestination, lateHintCapBeat) : 0;
  return Math.max(
    fallbackBeat,
    Number.isFinite(firstBackwardDestination) ? firstBackwardDestination : 0,
    boundedLateHint
  );
}
var LATE_ANCHOR_BRANCH_TOLERANCE = 1;
var LATE_ANCHOR_IMMEDIATE_RATIO = 0.6;
var LATE_ANCHOR_EARLIEST_SLACK_PCT = 0.02;
var LATE_ANCHOR_EARLIEST_SLACK_MIN = 4;
var LATE_ANCHOR_EXTRA_HOP_MAX_LANDING_PCT = 0.5;
var LATE_ANCHOR_NEARBY_SOURCE_WINDOW = 4;
var LATE_ANCHOR_NEARBY_IMMEDIATE_RATIO = 0.8;
function calculateBranchesToEarlyTarget(quanta, earlyTargetBeat) {
  const branchesNeeded = /* @__PURE__ */ new Map();
  for (const q of quanta) {
    branchesNeeded.set(
      q.which,
      q.which <= earlyTargetBeat ? 0 : Number.POSITIVE_INFINITY
    );
  }
  const maxIter = quanta.length;
  for (let iter = 0; iter < maxIter; iter += 1) {
    let changed = false;
    for (let i = quanta.length - 1; i >= 0; i -= 1) {
      const q = quanta[i];
      let best = branchesNeeded.get(q.which) ?? Number.POSITIVE_INFINITY;
      if (q.next) {
        best = Math.min(
          best,
          branchesNeeded.get(q.next.which) ?? Number.POSITIVE_INFINITY
        );
      }
      for (const neighbor of q.neighbors) {
        const destCost = branchesNeeded.get(neighbor.dest.which) ?? Number.POSITIVE_INFINITY;
        if (Number.isFinite(destCost)) {
          best = Math.min(best, destCost + 1);
        }
      }
      const current = branchesNeeded.get(q.which) ?? Number.POSITIVE_INFINITY;
      if (best < current) {
        branchesNeeded.set(q.which, best);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }
  return branchesNeeded;
}
function selectBestBackwardNeighborOutcome(q, earliestByBeat, branchesToTarget) {
  let best = null;
  for (const neighbor of q.neighbors) {
    const immediateBackward = q.which - neighbor.dest.which;
    if (immediateBackward <= 0) {
      continue;
    }
    const candidate = {
      branchesToTarget: branchesToTarget.get(neighbor.dest.which) ?? Number.POSITIVE_INFINITY,
      earliestReachable: earliestByBeat.get(neighbor.dest.which) ?? neighbor.dest.which,
      immediateBackward,
      distance: neighbor.distance
    };
    if (!best || candidate.branchesToTarget < best.branchesToTarget || candidate.branchesToTarget === best.branchesToTarget && candidate.earliestReachable < best.earliestReachable || candidate.branchesToTarget === best.branchesToTarget && candidate.earliestReachable === best.earliestReachable && candidate.distance < best.distance || candidate.branchesToTarget === best.branchesToTarget && candidate.earliestReachable === best.earliestReachable && candidate.distance === best.distance && candidate.immediateBackward > best.immediateBackward) {
      best = candidate;
    }
  }
  return best;
}
function buildAnchorTierRules(minLongBranch) {
  return [
    // best: direct or one-hop return with a long jump
    {
      maxAdditionalBranches: 1,
      minImmediateBackward: minLongBranch
    },
    // good: allow one extra hop and a medium jump
    {
      maxAdditionalBranches: 2,
      minImmediateBackward: Math.max(2, Math.floor(minLongBranch * 0.5))
    },
    // ok: allow deeper chaining as long as there is still a meaningful back jump
    {
      maxAdditionalBranches: 3,
      minImmediateBackward: Math.max(1, Math.floor(minLongBranch * 0.25))
    }
  ];
}
function compareAnchorOutcomeQuality(a, b) {
  return a.branchesToTarget - b.branchesToTarget || a.earliestReachable - b.earliestReachable || b.immediateBackward - a.immediateBackward || a.distance - b.distance;
}
function buildAnchorDecisionContext(quanta) {
  const earlyTargetBeat = resolveEarlyTargetBeat(quanta, 25);
  return {
    earlyTargetBeat,
    branchesToTarget: calculateBranchesToEarlyTarget(quanta, earlyTargetBeat),
    earliestByBeat: calculateEarliestReachableByBeat(quanta)
  };
}
function collectAnchorTierCandidates(quanta, range, rule, context) {
  const candidates = [];
  for (let i = range.end; i >= range.start; i -= 1) {
    const q = quanta[i];
    const outcome = selectBestBackwardNeighborOutcome(
      q,
      context.earliestByBeat,
      context.branchesToTarget
    );
    if (outcome && outcome.branchesToTarget <= rule.maxAdditionalBranches && outcome.earliestReachable <= context.earlyTargetBeat && outcome.immediateBackward >= rule.minImmediateBackward) {
      candidates.push({ index: i, outcome });
    }
  }
  return candidates;
}
function pickLatestAnchorCandidate(candidates) {
  let latest = candidates[0];
  for (let i = 1; i < candidates.length; i += 1) {
    if (candidates[i].index > latest.index) {
      latest = candidates[i];
    }
  }
  return latest;
}
function shouldPreferBestQualityOverLatest(bestQuality, latest) {
  const latestIsNearby = latest.index - bestQuality.index <= LATE_ANCHOR_NEARBY_SOURCE_WINDOW;
  const latestNeedsMoreBranches = latest.outcome.branchesToTarget > bestQuality.outcome.branchesToTarget;
  const nearbyImmediateFloor = Math.floor(
    bestQuality.outcome.immediateBackward * LATE_ANCHOR_NEARBY_IMMEDIATE_RATIO
  );
  const latestIsMeaningfullyShorter = latest.outcome.immediateBackward < nearbyImmediateFloor;
  return latestIsNearby && latestNeedsMoreBranches && latestIsMeaningfullyShorter;
}
function filterLateBiasAnchorCandidates(candidates, bestQuality, rule, quantaLength) {
  const earliestSlack = Math.max(
    LATE_ANCHOR_EARLIEST_SLACK_MIN,
    Math.floor(quantaLength * LATE_ANCHOR_EARLIEST_SLACK_PCT)
  );
  const immediateFloor = Math.max(
    rule.minImmediateBackward,
    Math.floor(bestQuality.outcome.immediateBackward * LATE_ANCHOR_IMMEDIATE_RATIO)
  );
  const maxExtraHopLandingBeat = Math.floor(
    quantaLength * LATE_ANCHOR_EXTRA_HOP_MAX_LANDING_PCT
  );
  return candidates.filter((candidate) => {
    const landingBeat = candidate.index - candidate.outcome.immediateBackward;
    const allowByLandingDepth = candidate.outcome.branchesToTarget === 0 || landingBeat <= maxExtraHopLandingBeat;
    return allowByLandingDepth && candidate.outcome.branchesToTarget <= bestQuality.outcome.branchesToTarget + LATE_ANCHOR_BRANCH_TOLERANCE && candidate.outcome.earliestReachable <= bestQuality.outcome.earliestReachable + earliestSlack && candidate.outcome.immediateBackward >= immediateFloor;
  });
}
function findBestTieredAnchorSource(quanta, context, minSourceIndex, minLongBranch) {
  const rules = buildAnchorTierRules(minLongBranch);
  const preferredLateStart = Math.max(
    minSourceIndex,
    Math.floor(quanta.length * 0.8)
  );
  const ranges = [
    { start: preferredLateStart, end: quanta.length - 1 },
    { start: minSourceIndex, end: preferredLateStart - 1 }
  ];
  for (const rule of rules) {
    for (const range of ranges) {
      if (range.end < range.start) {
        continue;
      }
      const candidates = collectAnchorTierCandidates(quanta, range, rule, context);
      if (candidates.length === 0) {
        continue;
      }
      const bestQuality = candidates.reduce(
        (best, candidate) => compareAnchorOutcomeQuality(candidate.outcome, best.outcome) < 0 ? candidate : best,
        candidates[0]
      );
      const lateBiasCandidates = filterLateBiasAnchorCandidates(
        candidates,
        bestQuality,
        rule,
        quanta.length
      );
      if (lateBiasCandidates.length > 0) {
        const latest = pickLatestAnchorCandidate(lateBiasCandidates);
        if (shouldPreferBestQualityOverLatest(bestQuality, latest)) {
          return bestQuality.index;
        }
        return latest.index;
      }
      return bestQuality.index;
    }
  }
  return null;
}
function insertBestBackwardBranch(quanta, threshold, maxThreshold, minSourceIndex = Math.floor(quanta.length * 0.66), context, minJump = 1) {
  const decisionContext = context ?? buildAnchorDecisionContext(quanta);
  const branches = [];
  for (let i = 0; i < quanta.length; i += 1) {
    const q = quanta[i];
    if (q.which < minSourceIndex) {
      continue;
    }
    for (const neighbor of q.allNeighbors) {
      if (neighbor.deleted) {
        continue;
      }
      const delta = i - neighbor.dest.which;
      if (delta >= minJump && neighbor.distance < maxThreshold) {
        if (neighbor.distance <= threshold) {
          continue;
        }
        branches.push({
          branchesToTarget: decisionContext.branchesToTarget.get(neighbor.dest.which) ?? Number.POSITIVE_INFINITY,
          earliestReachable: decisionContext.earliestByBeat.get(neighbor.dest.which) ?? neighbor.dest.which,
          immediateBackward: delta,
          distance: neighbor.distance,
          q,
          edge: neighbor
        });
      }
    }
  }
  if (branches.length === 0) {
    return null;
  }
  branches.sort(
    (a, b) => a.branchesToTarget - b.branchesToTarget || a.earliestReachable - b.earliestReachable || a.distance - b.distance || b.immediateBackward - a.immediateBackward
  );
  const best = branches[0];
  best.q.neighbors.push(best.edge);
  return best.q.which;
}
function findExistingAnchorSource(quanta, minLongBranch, context) {
  const decisionContext = context ?? buildAnchorDecisionContext(quanta);
  const minSourceIndex = Math.floor(quanta.length * 0.66);
  const tieredSource = findBestTieredAnchorSource(
    quanta,
    decisionContext,
    minSourceIndex,
    minLongBranch
  );
  if (tieredSource !== null) {
    return tieredSource;
  }
  let bestSource = -1;
  let bestBranchesToTarget = Number.POSITIVE_INFINITY;
  let bestEarliestReachable = Number.POSITIVE_INFINITY;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestImmediate = Number.NEGATIVE_INFINITY;
  for (let i = minSourceIndex; i < quanta.length; i += 1) {
    const q = quanta[i];
    for (const neighbor of q.neighbors) {
      const immediate = q.which - neighbor.dest.which;
      if (immediate <= 0) {
        continue;
      }
      const targetBranches = decisionContext.branchesToTarget.get(neighbor.dest.which) ?? Number.POSITIVE_INFINITY;
      if (targetBranches > 0) {
        continue;
      }
      const earliestReachable = decisionContext.earliestByBeat.get(neighbor.dest.which) ?? neighbor.dest.which;
      if (targetBranches < bestBranchesToTarget || targetBranches === bestBranchesToTarget && earliestReachable < bestEarliestReachable || targetBranches === bestBranchesToTarget && earliestReachable === bestEarliestReachable && neighbor.distance < bestDistance || targetBranches === bestBranchesToTarget && earliestReachable === bestEarliestReachable && neighbor.distance === bestDistance && q.which > bestSource || targetBranches === bestBranchesToTarget && earliestReachable === bestEarliestReachable && neighbor.distance === bestDistance && q.which === bestSource && immediate > bestImmediate) {
        bestSource = q.which;
        bestBranchesToTarget = targetBranches;
        bestEarliestReachable = earliestReachable;
        bestDistance = neighbor.distance;
        bestImmediate = immediate;
      }
    }
  }
  return bestSource >= 0 ? bestSource : null;
}
function calculateReachability(quanta) {
  const maxIter = 1e3;
  for (const q of quanta) {
    q.reach = quanta.length - q.which;
  }
  for (let iter = 0; iter < maxIter; iter += 1) {
    let changeCount = 0;
    for (let qi = 0; qi < quanta.length; qi += 1) {
      const q = quanta[qi];
      let changed = false;
      for (const neighbor of q.neighbors) {
        const q2 = neighbor.dest;
        if (q2.reach !== void 0 && q.reach !== void 0 && q2.reach > q.reach) {
          q.reach = q2.reach;
          changed = true;
        }
      }
      if (qi < quanta.length - 1) {
        const q2 = quanta[qi + 1];
        if (q2.reach !== void 0 && q.reach !== void 0 && q2.reach > q.reach) {
          q.reach = q2.reach;
          changed = true;
        }
      }
      if (changed) {
        changeCount += 1;
        for (let j = 0; j < q.which; j += 1) {
          const q2 = quanta[j];
          if (q2.reach !== void 0 && q.reach !== void 0 && q2.reach < q.reach) {
            q2.reach = q.reach;
          }
        }
      }
    }
    if (changeCount === 0) {
      break;
    }
  }
}
function findBestLastBeat(quanta, context, minLongBranch) {
  const minLastBranchIndex = Math.floor(quanta.length * 0.66);
  const tieredSource = findBestTieredAnchorSource(
    quanta,
    context,
    minLastBranchIndex,
    minLongBranch
  );
  if (tieredSource !== null) {
    const distanceToEnd = quanta.length - tieredSource;
    const q = quanta[tieredSource];
    const reach = q.reach !== void 0 ? (q.reach - distanceToEnd) * 100 / quanta.length : 0;
    return { index: tieredSource, longestReach: reach };
  }
  let bestEarlyIndex = -1;
  let bestEarlyTargetBranches = Number.POSITIVE_INFINITY;
  let bestEarlyReachable = Number.POSITIVE_INFINITY;
  let bestEarlyImmediate = Number.NEGATIVE_INFINITY;
  let bestEarlyDistance = Number.POSITIVE_INFINITY;
  let bestEarlyLongestReach = 0;
  let longest = 0;
  let longestReach = 0;
  for (let i = quanta.length - 1; i >= 0; i -= 1) {
    const q = quanta[i];
    const distanceToEnd = quanta.length - i;
    const reach = q.reach !== void 0 ? (q.reach - distanceToEnd) * 100 / quanta.length : 0;
    const bestOutcome = selectBestBackwardNeighborOutcome(
      q,
      context.earliestByBeat,
      context.branchesToTarget
    );
    if (bestOutcome) {
      if (i >= minLastBranchIndex && bestOutcome.earliestReachable <= context.earlyTargetBeat && (bestOutcome.branchesToTarget < bestEarlyTargetBranches || bestOutcome.branchesToTarget === bestEarlyTargetBranches && bestOutcome.earliestReachable < bestEarlyReachable || bestOutcome.branchesToTarget === bestEarlyTargetBranches && bestOutcome.earliestReachable === bestEarlyReachable && bestOutcome.distance < bestEarlyDistance || bestOutcome.branchesToTarget === bestEarlyTargetBranches && bestOutcome.earliestReachable === bestEarlyReachable && bestOutcome.distance === bestEarlyDistance && bestOutcome.immediateBackward > bestEarlyImmediate || bestOutcome.branchesToTarget === bestEarlyTargetBranches && bestOutcome.earliestReachable === bestEarlyReachable && bestOutcome.distance === bestEarlyDistance && bestOutcome.immediateBackward === bestEarlyImmediate && i > bestEarlyIndex)) {
        bestEarlyIndex = i;
        bestEarlyTargetBranches = bestOutcome.branchesToTarget;
        bestEarlyReachable = bestOutcome.earliestReachable;
        bestEarlyImmediate = bestOutcome.immediateBackward;
        bestEarlyDistance = bestOutcome.distance;
        bestEarlyLongestReach = reach;
      }
    }
    if (i >= minLastBranchIndex && reach > longestReach && q.neighbors.length > 0) {
      longestReach = reach;
      longest = i;
    }
  }
  if (bestEarlyIndex >= 0) {
    return { index: bestEarlyIndex, longestReach: bestEarlyLongestReach };
  }
  return { index: longest, longestReach };
}
function filterOutBadBranches(quanta, lastIndex) {
  for (let i = 0; i < lastIndex; i += 1) {
    const q = quanta[i];
    q.neighbors = q.neighbors.filter(
      (neighbor) => neighbor.dest.which < lastIndex
    );
  }
}
function hasSequentialBranch(q, neighbor, lastBranchPoint) {
  if (q.which === lastBranchPoint) {
    return false;
  }
  const qp = q.prev;
  if (!qp) {
    return false;
  }
  const distance = q.which - neighbor.dest.which;
  for (const prevNeighbor of qp.neighbors) {
    const odistance = qp.which - prevNeighbor.dest.which;
    if (distance === odistance) {
      return true;
    }
  }
  return false;
}
function filterOutSequentialBranches(quanta, lastBranchPoint) {
  for (let i = quanta.length - 1; i >= 1; i -= 1) {
    const q = quanta[i];
    q.neighbors = q.neighbors.filter(
      (neighbor) => !hasSequentialBranch(q, neighbor, lastBranchPoint)
    );
  }
}
function computeDefaultThreshold(quanta, config) {
  const targetBranchCount = quanta.length / 6;
  const densityConfig = {
    ...config,
    justBackwards: false,
    justLongBranches: false
  };
  for (let t = 10; t < config.maxBranchThreshold; t += 5) {
    const count = collectNearestNeighbors(quanta, t, densityConfig);
    if (count >= targetBranchCount) {
      return t;
    }
  }
  return config.maxBranchThreshold;
}
function addAnchorBranch(quanta, threshold, config) {
  const decisionContext = buildAnchorDecisionContext(quanta);
  const preferredLateStart = Math.floor(quanta.length * 0.8);
  const maxAnchorThreshold = longestBackwardBranch(quanta) < 50 ? 65 : 55;
  const existingAnchorSource = findExistingAnchorSource(
    quanta,
    config.minLongBranch,
    decisionContext
  );
  if (existingAnchorSource !== null && existingAnchorSource >= preferredLateStart) {
    return existingAnchorSource;
  }
  const minInsertedJump = config.justLongBranches ? Math.max(1, config.minLongBranch) : 1;
  const lateInsertedSource = insertBestBackwardBranch(
    quanta,
    threshold,
    maxAnchorThreshold,
    preferredLateStart,
    decisionContext,
    minInsertedJump
  );
  if (lateInsertedSource !== null) {
    return lateInsertedSource;
  }
  if (existingAnchorSource !== null) {
    return existingAnchorSource;
  }
  return insertBestBackwardBranch(
    quanta,
    threshold,
    maxAnchorThreshold,
    Math.floor(quanta.length * 0.66),
    decisionContext,
    minInsertedJump
  );
}
function applyBranchFilters(quanta, config, preferredLastBranchPoint) {
  calculateReachability(quanta);
  const decisionContext = buildAnchorDecisionContext(quanta);
  let selectedLastBranchPoint;
  let selectedLongestReach;
  if (preferredLastBranchPoint !== null && preferredLastBranchPoint >= 0 && preferredLastBranchPoint < quanta.length && quanta[preferredLastBranchPoint].neighbors.length > 0) {
    const q = quanta[preferredLastBranchPoint];
    const preferredOutcome = selectBestBackwardNeighborOutcome(
      q,
      decisionContext.earliestByBeat,
      decisionContext.branchesToTarget
    );
    const preferredCanReachTarget = preferredOutcome !== null && Number.isFinite(preferredOutcome.branchesToTarget);
    if (!preferredCanReachTarget) {
      selectedLastBranchPoint = -1;
      selectedLongestReach = 0;
    } else {
      const distanceToEnd = quanta.length - preferredLastBranchPoint;
      selectedLastBranchPoint = preferredLastBranchPoint;
      selectedLongestReach = q.reach !== void 0 ? (q.reach - distanceToEnd) * 100 / quanta.length : 0;
    }
  } else {
    const hasEligibleAnchorSource = findExistingAnchorSource(quanta, config.minLongBranch, decisionContext) !== null;
    if (!hasEligibleAnchorSource) {
      selectedLastBranchPoint = -1;
      selectedLongestReach = 0;
    } else {
      const { index, longestReach } = findBestLastBeat(
        quanta,
        decisionContext,
        config.minLongBranch
      );
      selectedLastBranchPoint = index;
      selectedLongestReach = longestReach;
    }
  }
  filterOutBadBranches(quanta, selectedLastBranchPoint);
  if (config.removeSequentialBranches) {
    filterOutSequentialBranches(quanta, selectedLastBranchPoint);
  }
  return { lastBranchPoint: selectedLastBranchPoint, longestReach: selectedLongestReach };
}
function buildJumpGraph(analysis2, config) {
  const quanta = analysis2.beats;
  const allEdges = [];
  precalculateNearestNeighbors(
    quanta,
    config.maxBranches,
    config.maxBranchThreshold,
    allEdges
  );
  const computedThreshold = computeDefaultThreshold(quanta, config);
  const threshold = config.currentThreshold !== 0 ? config.currentThreshold : computedThreshold;
  collectNearestNeighbors(quanta, threshold, config);
  const preferredLastBranchPoint = addAnchorBranch(quanta, threshold, config);
  const { lastBranchPoint, longestReach } = applyBranchFilters(
    quanta,
    config,
    preferredLastBranchPoint
  );
  return {
    computedThreshold,
    currentThreshold: threshold,
    lastBranchPoint,
    totalBeats: quanta.length,
    longestReach,
    allEdges
  };
}

// packages/shared/src/background/backgroundTimer.ts
var isDocumentHidden = typeof document !== "undefined" && document.hidden;

// packages/shared/src/engine/JukeboxEngine.ts
var DEFAULT_JUKEBOX_CONFIG = {
  maxBranches: 4,
  maxBranchThreshold: 80,
  currentThreshold: 0,
  justBackwards: false,
  justLongBranches: false,
  removeSequentialBranches: false,
  minRandomBranchChance: 0.18,
  maxRandomBranchChance: 0.5,
  randomBranchChanceDelta: 0.02,
  minLongBranch: 0,
  minLongBranchPercent: DEFAULT_MIN_LONG_BRANCH_PERCENT
};

// packages/shared/src/engine/omarchy-entry.ts
var analysis = normalizeAnalysis(JSON.parse((0, import_node_fs.readFileSync)(process.argv[2], "utf8")));
var graph = buildJumpGraph(analysis, DEFAULT_JUKEBOX_CONFIG);
console.log(JSON.stringify({
  anchor: graph.lastBranchPoint + 1,
  beats: analysis.beats.map((beat) => [
    beat.start,
    beat.duration,
    beat.neighbors.map((edge) => edge.dest.which + 1)
  ])
}));
