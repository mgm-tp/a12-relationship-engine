/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
