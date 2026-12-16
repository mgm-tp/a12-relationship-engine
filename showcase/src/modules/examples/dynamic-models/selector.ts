// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	Model,
	type Selector,
	ModelSelectors,
	LocaleSelectors,
	ActivitySelectors
} from "@com.mgmtp.a12.client/client-core";
import {
	type Models,
	isFormModel,
	type EngineState,
	createEngineStore,
	FormEngineSelectors
} from "@com.mgmtp.a12.formengine/formengine-core";

export namespace CustomFormEngineSelectors {
	/**
	 * Custom implementation of the engine state selector that retrieves the
	 * `models` property of the engine state by the `taskType` property of the
	 * {@link Activity.Descriptor}.
	 *
	 * If no `taskType` property exists, then the result of
	 * {@link FormEngineSelectors.engineState} is returned.
	 */
	export function engineState(activityId: string): Selector<EngineState | undefined> {
		return function engineStateSelector(state) {
			// Use default selector if activity does not belong to dynamic model loading
			if (!isActivityRelevantForDynamicModelLoading(state, activityId)) {
				return FormEngineSelectors.engineState(activityId)(state);
			}

			const models = CustomFormEngineSelectors.models(activityId)(state);
			const ui = FormEngineSelectors.uiState(activityId)(state);

			return models && ui
				? createEngineStore({
						models,
						ui,
						data: FormEngineSelectors.dataState(activityId)(state),
						locale: LocaleSelectors.locale()(state)
					})
				: undefined;
		};
	}

	/**
	 * Custom implementation of the model selector that retrieves models by
	 * the `taskType` property of the {@link Activity.Descriptor}.
	 */
	export function models(activityId: string): Selector<Models | undefined> {
		return (state) => {
			const activity = ActivitySelectors.activityById(activityId)(state);

			if (activity === undefined) {
				return undefined;
			}

			const documentModelName = `${activity.descriptor.taskType}-document`;
			const documentAndValidationModel = selectModelOrThrow(
				documentModelName,
				Model.isDocumentAndValidationModel
			)(state);

			if (documentAndValidationModel === undefined) {
				return undefined;
			}

			const formModelName = `${activity.descriptor.taskType}-form`;
			const formModel = selectModelOrThrow(formModelName, isFormModel)(state);

			if (formModel === undefined) {
				return undefined;
			}

			const { generatedCodeAccessor: validatorProvider } = documentAndValidationModel;

			return {
				documentModel: documentAndValidationModel,
				validatorProvider,
				formModel
			};
		};
	}

	function isActivityRelevantForDynamicModelLoading(state: object, activityId: string): boolean {
		return ActivitySelectors.activityById(activityId)(state)?.descriptor.taskType !== undefined;
	}

	const selectModelOrThrow: typeof ModelSelectors.modelByName = function selectModelOrThrow(modelName, typeGuard) {
		const modelSelector = ModelSelectors.modelByName(modelName, typeGuard);
		const modelErrorSelector = ModelSelectors.modelErrorByName(modelName);

		return (state) => {
			const formModel = modelSelector(state);

			if (formModel === undefined) {
				const error = modelErrorSelector(state);

				if (error) {
					throw error;
				}
			}

			return formModel;
		};
	};
}
