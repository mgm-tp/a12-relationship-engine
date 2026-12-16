// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { select, type SagaGenerator } from "typed-redux-saga";

import { preProcessDocument, createEmptyDocument } from "@com.mgmtp.a12.formengine/formengine-core";
import type { GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { ModelSelectors } from "../../../../store/index.js";

export interface CreateInitializedDocumentParams {
	readonly activityId: string;
	/** The docRef the new document's envelope (`id`) and graph node are keyed by. */
	readonly docRef: string;
	/** The document model the caller is drafting; a Form Model targeting anything else yields `{}`. */
	readonly targetModelId: string;
}

/** Initializes a new (`__NEW__`) document from the activity root's Form Model, mirroring the platform's createEmptyDocument → preProcessDocument order; returns `{}` when no Form Model resolves or the resolved one targets a different document model than `targetModelId`. @internal */
export function* createInitializedDocument(params: CreateInitializedDocumentParams): SagaGenerator<object> {
	const { activityId, docRef, targetModelId } = params;
	const rootFormModel = yield* select(ModelSelectors.rootFormModel(activityId));

	if (!rootFormModel || rootFormModel.documentAndValidationModel.header.id !== targetModelId) {
		return {};
	}

	const { formModel, documentAndValidationModel } = rootFormModel;
	const { generatedCodeAccessor: validatorProvider, ...documentModel } = documentAndValidationModel;

	const document: GroupInstance = {
		id: docRef,
		modelId: documentAndValidationModel.header.id,
		...createEmptyDocument(documentAndValidationModel, formModel)
	};

	const result = preProcessDocument({
		document,
		isNewInstance: true,
		models: { formModel, documentModel, validatorProvider }
	});

	const { id, modelId, ...documentBody } = result.document;

	return documentBody;
}
