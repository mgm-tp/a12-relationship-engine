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

import { test, expect, describe } from "vitest";

import type { Model, ModelMap } from "@com.mgmtp.a12.client/client-core";
import type { QueryModel as QueryModelDefinition } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { queryModel } from "./queryModel.js";

const QUERY_MODEL_NAME = "MyQueryModel";
const DOCUMENT_MODEL_NAME = "MyDocumentModel";
const NON_QUERY_MODEL_NAME = "NotAQueryModel";

function fakeQueryModel(id: string, documentModelName: string | undefined): QueryModelDefinition {
	return {
		header: {
			id,
			modelType: "query",
			modelVersion: "1",
			modelReferences: documentModelName ? [{ modelType: "document", reference: documentModelName }] : undefined
		},
		content: {
			targetDocumentModel: "SomeDocumentModel",
			projectionName: "document",
			paging: { pageNumber: 0, pageSize: 20 }
		}
	};
}

function fakeDocumentModel(id: string): Model.DocumentAndValidationModel {
	return {
		header: { id, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: { id, name: id, type: "Group", repeatability: 1, elements: [] }
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	};
}

function stateWithModels(models: ModelMap): object {
	return { activities: {}, models: { applicationModel: {}, modelGraph: {}, models } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.queryModel", () => {
	test("resolves the QueryModel bundle by query model name", () => {
		const models = {
			[QUERY_MODEL_NAME]: fakeQueryModel(QUERY_MODEL_NAME, DOCUMENT_MODEL_NAME),
			[DOCUMENT_MODEL_NAME]: fakeDocumentModel(DOCUMENT_MODEL_NAME)
		};

		const result = queryModel(QUERY_MODEL_NAME)(stateWithModels(models));

		expect(result?.queryModel.header.id).toBe(QUERY_MODEL_NAME);
		expect(result?.documentModel.header.id).toBe(DOCUMENT_MODEL_NAME);
	});

	test("returns undefined when the named model is not a query model", () => {
		const models = {
			[NON_QUERY_MODEL_NAME]: {
				header: { id: NON_QUERY_MODEL_NAME, modelType: "form", modelVersion: "1" },
				content: {}
			}
		};

		expect(queryModel(NON_QUERY_MODEL_NAME)(stateWithModels(models))).toBeUndefined();
	});

	test("returns undefined when the query model has no document model reference", () => {
		const models = { [QUERY_MODEL_NAME]: fakeQueryModel(QUERY_MODEL_NAME, undefined) };

		expect(queryModel(QUERY_MODEL_NAME)(stateWithModels(models))).toBeUndefined();
	});

	test("returns undefined when the referenced document model cannot be resolved", () => {
		const models = { [QUERY_MODEL_NAME]: fakeQueryModel(QUERY_MODEL_NAME, DOCUMENT_MODEL_NAME) };

		expect(queryModel(QUERY_MODEL_NAME)(stateWithModels(models))).toBeUndefined();
	});
});
