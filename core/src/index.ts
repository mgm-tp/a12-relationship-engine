// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export * from "./internal/relationship/index.js";
export * from "./internal/cdm/cdd/core/index.js";
export * from "./internal/cdm/cdd/redux/index.js";
export * from "./internal/cdm/index.js";
export * from "./internal/documentGraph/core/index.js";
export * from "./internal/documentGraph/redux/index.js";
export * from "./internal/server-connectors/request-selector-map.js";

export * from "./main/applicationFactory.js";

/**
 * @experimental
 * Collection of API from the new Relationship Engine architecture
 * which is planned to be used by other components.
 *
 * More public APIs are to come but not at this stage, due to the need of stabilization
 */
export * from "./main/composable.js";
export * from "./main/factories.js";

export * from "./store/index.js";
// Explicit re-export resolves TS2308 ambiguity: store/internal/state.ts also exports DocumentGraph (@internal),
// but the public DocumentGraph is the legacy type from documentGraph/core.
export type { DocumentGraph } from "./internal/documentGraph/core/index.js";

export * from "./models/index.js";

export * from "./view/index.js";

export * from "./client/index.js";
