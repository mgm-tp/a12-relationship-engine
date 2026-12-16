// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type React from "react";
import { Provider } from "react-redux";

import { renderHook } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import { OverviewEngineSelectors, type JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowEventHandlerGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ChangelogSelectors, RelationshipEngineActions } from "../../../../store/index.js";
import { RelationshipEngineComponentContextProvider } from "../../context/ComponentContext.js";

import { useDraftingRowEventHandlers } from "./useDraftingRowEventHandlers.js";

const ACTIVITY_ID = "drafting-row-click-activity";
const SELECTED = { type: "selected", feature: "relationship", instanceId: "instance-1" } as const;
const DRAFTING_DOC: JSONDocument = { id: "draft-doc", modelId: "Person" };
const DRAFTING_LINK: JSONDocument = { id: "target-doc", modelId: "Person", linkId: "draft-link" };
const SAVED_ROW: JSONDocument = { id: "saved-doc", modelId: "Person" };

const baseOnClick = vi.fn();
const baseHandlers: RowEventHandlerGetter<JSONDocument> = () => ({ onClick: baseOnClick });

function renderDraftingHandlers(
	rowEventHandlers: RowEventHandlerGetter<JSONDocument> | undefined,
	rowActivationType?: string
) {
	const store = configureStore()({ activities: {} });
	vi.spyOn(OverviewEngineSelectors, "modelsState").mockReturnValue(
		() => ({ overviewModel: { content: { rowActivation: rowActivationType && { type: rowActivationType } } } }) as never
	);

	function Wrapper(props: { readonly children: React.ReactNode }) {
		return (
			<Provider store={store}>
				<RelationshipEngineComponentContextProvider
					activityId={ACTIVITY_ID}
					uiModel={{ content: { relationshipName: "Rel", targetRole: "target" } } as RelationshipUiModel}
					dataHolderDescriptor={SELECTED}
					instanceId="instance-1"
					sourceDocRef="source-doc">
					{props.children}
				</RelationshipEngineComponentContextProvider>
			</Provider>
		);
	}

	const { result } = renderHook(() => useDraftingRowEventHandlers(rowEventHandlers), { wrapper: Wrapper });

	return { getter: result.current, store };
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.overviewEngine.useDraftingRowEventHandlers", () => {
	beforeEach(() => {
		baseOnClick.mockReset();
		vi.spyOn(ChangelogSelectors, "draftingDocs").mockReturnValue(() => [
			{ docRef: "draft-doc", document: {}, documentModelName: "Person" }
		]);
		vi.spyOn(ChangelogSelectors, "draftingLinks").mockReturnValue(() => [
			{ linkId: "draft-link", targetDocRef: "target-doc", targetDocument: {}, targetDocumentModelName: "Person" }
		]);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("a drafting document row dispatches onDraftingRowClicked instead of the row click", () => {
		const { getter, store } = renderDraftingHandlers(baseHandlers);

		getter?.({ row: DRAFTING_DOC, rowIndex: 0 }).onClick?.({} as never);

		expect(baseOnClick).not.toHaveBeenCalled();
		expect(store.getActions()).toStrictEqual([
			RelationshipEngineActions.Events.onDraftingRowClicked({
				activityId: ACTIVITY_ID,
				documentId: "draft-doc",
				linkId: undefined,
				dataHolderDescriptor: SELECTED,
				customEvent: undefined
			})
		]);
	});

	test("a drafting link row dispatches onDraftingLinkClicked", () => {
		const { getter, store } = renderDraftingHandlers(baseHandlers);

		getter?.({ row: DRAFTING_LINK, rowIndex: 1 }).onClick?.({} as never);

		expect(store.getActions()).toStrictEqual([
			RelationshipEngineActions.Events.onDraftingLinkClicked({
				activityId: ACTIVITY_ID,
				documentId: "target-doc",
				linkId: "draft-link",
				dataHolderDescriptor: SELECTED,
				customEvent: undefined
			})
		]);
	});

	test("other rows keep Overview Engine's handlers", () => {
		const { getter } = renderDraftingHandlers(baseHandlers);

		getter?.({ row: SAVED_ROW, rowIndex: 2 }).onClick?.({} as never);

		expect(baseOnClick).toHaveBeenCalledTimes(1);
	});

	test("drafting rows stay clickable where Overview Engine gives no handlers, as on the legacy table", () => {
		const { getter, store } = renderDraftingHandlers(undefined);

		getter?.({ row: DRAFTING_DOC, rowIndex: 0 }).onClick?.({} as never);

		expect(store.getActions()).toHaveLength(1);
		expect(getter?.({ row: SAVED_ROW, rowIndex: 1 })).toStrictEqual({});
	});

	test("a non-interactive row activation leaves drafting rows without onClick", () => {
		const { getter } = renderDraftingHandlers(baseHandlers, "non_interactive");

		expect(getter?.({ row: DRAFTING_DOC, rowIndex: 0 }).onClick).toBeUndefined();
	});
});
