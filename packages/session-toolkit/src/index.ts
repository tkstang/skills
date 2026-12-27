export { getCapabilities } from './capabilities.js';
export type { Capabilities, CapabilityId, Envelope } from './capabilities.js';
export { parseTranscript } from './reader.js';
export type {
  ReadOptions,
  TranscriptMessage,
  TranscriptPage,
  SourceRecord,
  ReadDiagnostic,
} from './reader.js';
export { ToolkitError } from './domain.js';
export type { Provider, ErrorCode } from './domain.js';
export {
  identifyCurrentTranscript,
  revalidateCurrentTranscript,
} from './identity.js';
export type {
  CurrentTranscriptOptions,
  CurrentTranscriptIdentity,
} from './identity.js';
export { listSessions, readTranscript } from './discovery.js';
export type {
  DiscoveryOptions,
  DiscoveryResult,
  SessionCandidate,
  SessionReadOptions,
  StoreContext,
} from './discovery.js';
export { readEvidence } from './evidence.js';
export type { EvidenceOptions } from './evidence.js';
export { exportMarkdown, renderTranscriptMarkdown } from './export.js';
export type { ExportOptions, ExportResult } from './export.js';

export { searchSessions, estimateSearch } from './search.js';
export type {
  SearchOptions,
  SearchResult,
  SessionHit,
  Snippet,
  SearchDiagnostics,
  SourceReport,
  EstimateResult,
  EstimateRuntime,
} from './search.js';

export { indexSessions } from './index-sessions.js';
export type {
  AuthorCounts,
  IndexGap,
  IndexOptions,
  IndexResult,
  IndexedSession,
} from './index-sessions.js';
export type { AuthorKind, MessageAuthor } from './author.js';

export { captureActivity } from './activity.js';
export type {
  ActivityOptions,
  ActivityCapture,
  ActivityEvent,
} from './activity.js';
