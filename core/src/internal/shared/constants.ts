// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/** @internal */
export namespace A12InternalConstants {
	export const LINK_ENTITY_DOC_REF_SPEC = "metadata.docRef";
	export const TARGET_GROUP_NAME = "target";
	export const RELATIONSHIP_GROUP_NAME = "relationship";
	export const ADD_DOC_OPERATION = "addDocumentOperation";
	export const SPEL_CREATED_DOC_REF = `#{#${ADD_DOC_OPERATION}.${LINK_ENTITY_DOC_REF_SPEC}}`;
}
