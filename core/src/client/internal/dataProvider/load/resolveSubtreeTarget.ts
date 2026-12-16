// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

/** @internal */
export interface ResolvedSubtreeTarget {
	readonly targetDocumentModel: string;
	readonly isCdm: boolean;
}

/** Resolves a CDM by `modelId` or `rootDocumentModelId` (first wins) and picks the matching projection, independent of `groupPath`. @internal */
export function resolveSubtreeTarget(
	modelGraph: ModelGraph | undefined,
	documentModelName: string
): ResolvedSubtreeTarget {
	const cdms = modelGraph?.composeDocumentModels ?? [];
	const byModelId = cdms.find(function matchesCdmId(cdm) {
		return cdm.modelId === documentModelName;
	});
	const byRootDocumentModel =
		byModelId ??
		cdms.find(function matchesCdmRoot(cdm) {
			return cdm.rootDocumentModelId === documentModelName;
		});

	const isCdm = byRootDocumentModel !== undefined;
	const targetDocumentModel = byRootDocumentModel?.modelId ?? documentModelName;

	return { targetDocumentModel, isCdm };
}
