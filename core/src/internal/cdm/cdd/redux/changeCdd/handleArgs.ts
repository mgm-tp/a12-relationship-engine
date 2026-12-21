// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type Change } from "@com.mgmtp.a12.formengine/formengine-core";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type PresentRelationshipsCache } from "../../../cddUtils/setValue.js";

/**
 * @internal
 *
 * Change document handler parameters.
 */
export interface HandleArgs {
	activityId: string;
	document: object;
	documentModels: DocumentModel[];
	modelGraph: ModelGraph;
	change: Change;
	newDocRef(baseName: string): string;
	cache?: PresentRelationshipsCache;
}
