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
