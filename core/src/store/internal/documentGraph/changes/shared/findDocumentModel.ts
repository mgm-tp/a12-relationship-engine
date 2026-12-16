// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Model, type ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

/** @internal */
export function findDocumentModel(
	modelsInScene: ReferencedModel.Instance[],
	modelName: string
): DocumentModel | undefined {
	const referencedModel = modelsInScene.find(
		({ model }) => Model.isDocumentModel(model) && model.header.id === modelName
	);

	if (!referencedModel || !Model.isDocumentModel(referencedModel.model)) {
		return undefined;
	}

	return referencedModel.model;
}
