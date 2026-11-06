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
