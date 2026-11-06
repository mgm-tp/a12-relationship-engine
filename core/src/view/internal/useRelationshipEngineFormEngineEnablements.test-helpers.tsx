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
