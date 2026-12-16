// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Model } from "@com.mgmtp.a12.base/base-model-api";

/** Raw legacy generated document model as stored in workspace JSON (stub shape only — not the kernel DocumentModel). */
export interface LegacyGeneratedDocumentModel extends Model {
	readonly content: {
		readonly modelRoot: {
			readonly rootGroups?: readonly LegacyGeneratedDocumentModel.RootGroup[];
		};
	};
}

export namespace LegacyGeneratedDocumentModel {
	/**
	 * Inner element in a generated-doc stub. Wrapper groups normally carry only includeConfig.reference;
	 * the inline-field variant (e.g. Category-style docs) nests elements instead.
	 */
	export interface GeneratedDocWrapperElement {
		readonly type: string;
		readonly id: string;
		readonly name: string;
		readonly Group?: {
			readonly repeatability?: number;
			readonly includeConfig?: { readonly reference: string };
			readonly elements?: readonly GeneratedDocWrapperElement[];
		};
		readonly Field?: { readonly fieldType?: { readonly type: string } };
	}

	/** A root group in the raw JSON form of a generated document model (e.g., "target" or "relationship" group). */
	export interface RootGroup {
		readonly type: string;
		readonly id: string;
		readonly name: string;
		readonly Group?: {
			readonly repeatability?: number;
			readonly elements?: readonly GeneratedDocWrapperElement[];
		};
	}
}
