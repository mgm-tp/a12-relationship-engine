// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdmCommons
 * @experimental
 */

interface RelationshipGroupAnnotations {
	readonly relationship: string;
	readonly sourceRole: string;
	readonly targetRole: string;
	readonly targetDocumentModel: string;
}

export interface RelationshipGroupInformation extends RelationshipGroupAnnotations {
	readonly cdmGroupName: string;
	readonly multiplicity: number;
}

// creates a string literal union type by taking the keys of the interface and prefixing each with 'cdm.'
export type RelationshipGroupAnnotation = `cdm.${keyof RelationshipGroupAnnotations}`;
