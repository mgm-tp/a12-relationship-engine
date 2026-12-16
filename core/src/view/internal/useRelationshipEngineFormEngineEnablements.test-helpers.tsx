// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { renderHook } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import type { MockInstance } from "vitest";
import { vi } from "vitest";

import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormEngineViews, FormModel, Models } from "@com.mgmtp.a12.formengine/formengine-core";

import { UiStateSelectors } from "../../store/index.js";

import { useRelationshipEngineFormEngineEnablements } from "./useRelationshipEngineFormEngineEnablements.js";

export type Enablements = FormEngineViews.FormEngineProps["enablements"];

export const ACTIVITY_ID = "form-engine-enablements-hook-test-activity";

export function formModelWithEventButtons(names: ReadonlyArray<string>): FormModel {
	return {
		header: { id: "form1", modelType: "form", modelVersion: "1" },
		content: {
			subHeaderBox: { id: "subHeaderBox1" },
			footerBox: {
				id: "footerBox1",
				majorButtons: { button: names.map((name) => ({ type: "EVENT", id: `id-${name}`, name, scope: "ALWAYS" })) }
			},
			screens: [],
			fieldConfiguration: { fieldMap: {} },
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {}
		}
	};
}

export function models(formModel: FormModel): Models {
	return { documentModel: {} as Models["documentModel"], formModel };
}

/** A selector returning one fixed `Models` instance, so `useSelector` sees a stable reference. */
export function fixedModels(formModel: FormModel): () => Models {
	const fixed = models(formModel);

	return () => fixed;
}

export function renderUseFormEngineEnablements(base: Enablements) {
	const store = configureStore()({ activities: {} });

	return renderHook(() => useRelationshipEngineFormEngineEnablements(ACTIVITY_ID, base), {
		wrapper: ({ children }) => <Provider store={store}>{children}</Provider>
	});
}

export function spyOnEnablementSelectors(): {
	hasActiveChildActivitySpy: MockInstance<typeof UiStateSelectors.hasActiveChildActivity>;
	modelsSpy: MockInstance<typeof FormEngineSelectors.models>;
} {
	return {
		hasActiveChildActivitySpy: vi.spyOn(UiStateSelectors, "hasActiveChildActivity"),
		modelsSpy: vi.spyOn(FormEngineSelectors, "models")
	};
}
