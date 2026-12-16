// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { flatten } from "../../commons/utils.js";

/**
 * @internal
 *
 * Graph representation of the CDM for server request creation
 * - single root document model (reference)
 * - directed relationships
 * - minimal required properties
 */
export interface CDM_Graph {
	readonly root: DocModelReference;
	readonly relationships: DirectedRelationships;
}

/** @internal */
export interface DirectedRelationships {
	[sourceModelId: string]: CdmRelationship[];
}

/** @internal */
export interface DocModelReference {
	name: string;
}

/** @internal */
export interface CdmRelationship {
	readonly name: string;
	readonly sourceRole: string;
	readonly targetRole: string;
	readonly targetDocumentModel: string;
}

/** @internal */
export namespace CDM_Graph {
	export function createSimpleDocModel(name: string): DocModelReference {
		return { name };
	}

	export function relationshipById(smg: CDM_Graph, id: string): CdmRelationship | undefined {
		return flatten(smg.relationships).find((r) => r.name === id);
	}
}
