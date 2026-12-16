// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import { type DocumentModel, DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade";

/** @internal */
export const documentServiceFactory = new DocumentServiceFactory();

/**
 * Resolves an elementRef to a field path via the kernel's DocumentModelSearchService (matching OverviewEngine).
 * @internal
 */
export function resolveFieldPathByElementRef(documentModel: DocumentModel, elementRef: string): string | undefined {
	const searchService = documentServiceFactory.getDocumentModelSearchService(documentModel);
	const modelPath = searchService.getPathById(elementRef);

	if (!modelPath) {
		return undefined;
	}

	return ModelPath.toString(modelPath);
}
