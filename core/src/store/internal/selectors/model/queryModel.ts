// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { DocumentModel, IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import { isQueryModel, type QueryModel as QueryModelDefinition } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { createSelector } from "../selector.js";

import { documentModelReference } from "./base.js";

/**
 * Bundle of a query model with document model; returns `undefined` when not yet loaded.
 * @experimental
 */
export interface QueryModel {
	readonly queryModel: QueryModelDefinition;
	readonly documentModel: DocumentModel;
	readonly validatorProvider: IGeneratedCodeAccessor;
}

/**
 * Selects a QueryModel bundle by query model name.
 * @experimental
 */
export function queryModel(queryModelName: string): Selector<QueryModel | undefined> {
	return (state) => queryModelReselect(state, queryModelName);
}

const queryModelReselect = createSelector(
	[(state: object) => ClientModelSelectors.models()(state), (_state: object, queryModelName: string) => queryModelName],
	(models, queryModelName): QueryModel | undefined => {
		const queryModelRaw = models[queryModelName];

		if (!isQueryModel(queryModelRaw)) {
			return undefined;
		}

		const documentModelName = documentModelReference(queryModelRaw);

		if (!documentModelName) {
			return undefined;
		}

		const docModelRaw = models[documentModelName];

		if (!Model.isDocumentAndValidationModel(docModelRaw)) {
			return undefined;
		}

		const { generatedCodeAccessor: validatorProvider } = docModelRaw;

		return { documentModel: docModelRaw, validatorProvider, queryModel: queryModelRaw };
	}
);
