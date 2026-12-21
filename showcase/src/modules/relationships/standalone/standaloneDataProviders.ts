// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { SagaIterator } from "redux-saga";
import { call, put, select } from "typed-redux-saga";

import {
	ActivityActions,
	ActivitySelectors,
	type Activity,
	NEW_INSTANCE_IDENTIFIER,
	type DataProvider,
	LocaleSelectors,
	Model,
	ModelSelectors,
	StoreSagas,
	type Selector
} from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, type DocumentSpec } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { Relationship, RelationshipFactories } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
// eslint-disable-next-line no-restricted-imports
import { RequestBuilder } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core/lib/internal/server-connectors/requestBuilder.js";

const standaloneModuleSingleDocumentDataProvider: DataProvider = {
	name: "StandaloneSingleDocumentDataProvider",
	canHandle(config: DataProvider.CanHandleConfig): boolean {
		const { activityId, activities, dataHolder, operation } = config;
		const activity = activities[activityId];
		const descriptor = activity?.descriptor;
		return (
			isMatchedOperationAndDescriptor(operation, descriptor) &&
			!isRelationshipDataHolder(dataHolder) &&
			descriptor?.instance !== NEW_INSTANCE_IDENTIFIER
		);
	},
	*provideData(config: DataProvider.ProvideDataConfig): SagaIterator<void> {
		const { activityId } = config;
		const activity = yield* select(ActivitySelectors.activityById(activityId));
		const instance = activity?.descriptor.instance;
		if (!instance) {
			throw new Error(`Instance must be set for activityId ${activityId}.`);
		}

		const request = RequestBuilder.query("LoadSingleDocumentForStandAloneRelationship", {
			targetDocumentModel: instance.split("/")[0],
			projectionName: "document",
			constraint: {
				operator: "exact_match",
				field: "/__meta/docRef",
				value: instance
			},
			paging: { pageNumber: 0, pageSize: 1 }
		});

		const { language } = yield* select(LocaleSelectors.locale());
		const [response] = yield* call(() => Dispatcher.rpc(language, [request]));

		if (!response.result.entries.length) {
			throw new Error(`No document entry found for docRef ${instance}`);
		}

		const { document: loadedDocument, docRef, documentModelName } = response.result.entries[0] as DocumentSpec;

		const document = { ...loadedDocument, id: docRef, modelId: documentModelName };

		yield* put(ActivityActions.setData({ activityId, data: { document } }));
	}
};

const standaloneModuleRelationshipDataProvider: DataProvider = {
	name: "StandaloneRelationshipDataProvider",
	canHandle(config: DataProvider.CanHandleConfig): boolean {
		const { activityId, activities, dataHolder, operation } = config;
		const activity = activities[activityId];
		const descriptor = activity?.descriptor;
		return isMatchedOperationAndDescriptor(operation, descriptor) && isRelationshipDataHolder(dataHolder);
	},
	*provideData(config: DataProvider.ProvideDataConfig): SagaIterator<void> {
		const { activityId } = config;
		const modelsSelector: Selector<{ stateChanged: boolean; returnValue: object | null }> = (state) => {
			const models = ModelSelectors.modelInScene({ activityId, modelType: "overview" })(state);
			if (!models || Model.Error.isInstance(models)) {
				return { stateChanged: models !== undefined, returnValue: null };
			}
			return { stateChanged: true, returnValue: models };
		};
		// wait for overview models
		const models = yield* call(() => StoreSagas.waitForStateChange(modelsSelector));
		if (!models) {
			throw new Error(`Models not found ${activityId}.`);
		}

		const relationshipDataProvider = RelationshipFactories.createRelationshipDataProvider();
		return yield* call(relationshipDataProvider.provideData, config);
	}
};

function isRelationshipDataHolder(dataHolder: Activity.DataHolder): boolean {
	return Relationship.LinkDataHolder.isInstance(dataHolder) || Relationship.CandidateDataHolder.isInstance(dataHolder);
}

function isMatchedOperationAndDescriptor(
	operation: DataProvider.Operation,
	descriptor: Activity.Descriptor | undefined
) {
	return operation === "load" && descriptor?.feature === "Standalone" && !!descriptor?.instance;
}

export const standaloneDataProviders = [
	standaloneModuleSingleDocumentDataProvider,
	standaloneModuleRelationshipDataProvider
];
