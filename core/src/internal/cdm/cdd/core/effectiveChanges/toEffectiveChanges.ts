// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import { type DocumentGraph } from "../../../../documentGraph/core/documentGraph.js";
import { type DgChangeLog } from "../../../../documentGraph/core/slices.js";
import { type DeepReadonly } from "../../../../documentGraph/core/utilityTypes.js";

import { documentsWithMetaData, type DocumentWithMutationMetadata } from "./documentsWithMetaData.js";
import { linksWithMetaData, type LinkWithMutationMetadataAndTime } from "./linksWithMetaData.js";

/**
 * @internal
 * Contains all effective changes of links and documents from the change log
 */
export interface EffectiveChangeList {
	readonly links: LinkWithMutationMetadataAndTime[];
	readonly documents: DocumentWithMutationMetadata[];
}

/**
 * @internal
 * Returns all effective link and document changes of the changelog
 */
export function toEffectiveChanges(
	documentGraph: DeepReadonly<DocumentGraph>,
	changeLog: DgChangeLog
): EffectiveChangeList {
	return {
		links: linksWithMetaData(documentGraph, changeLog),
		documents: documentsWithMetaData(documentGraph, changeLog)
	};
}
