// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdmCommons
 * @experimental
 */
import { type DocRef, type RelshPath } from "../../documentGraph/core/index.js";

export interface QueryPath {
	readonly docRef: DocRef;
	readonly path: RelshPath;
}
