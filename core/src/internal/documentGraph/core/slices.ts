// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module documentGraph/core
 * @experimental
 */
import { type Change, type ChangeLog } from "./changeLog/changeLog.js";
import { type DocumentGraph } from "./documentGraph.js";
import { type DeepReadonly } from "./utilityTypes.js";

export type _ChangeLogT_ = DeepReadonly<DocumentGraph>;

export interface DgSlice {
	readonly documentGraph: DeepReadonly<DocumentGraph>;
}

export interface DgChangeLogSlice {
	readonly changeLog: DgChangeLog; // <=== own Dataholder and managed by own reducers
}

export type DgChange = Change<_ChangeLogT_>;
export type DgChangeLog = ChangeLog<_ChangeLogT_>;
