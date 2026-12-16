// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { render } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import {
	OverviewEngineSelectors,
	type JSONDocument,
	type WidgetMap as OEWidgetMap
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowEventHandlerGetter, RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ChangelogSelectors } from "../../../../store/index.js";
import { RelationshipEngineComponentContextProvider } from "../../context/ComponentContext.js";
import { SelectedItemsRowClassName } from "../shared/useSelectedItemsRowStyling.js";

import { relationshipEngineDataTable } from "./RelationshipEngineTable.js";

type DataTableWidget = NonNullable<OEWidgetMap["DataTable"]>;
type DataTableProps = React.ComponentProps<DataTableWidget>;

const SELECTED = { type: "selected", feature: "relationship", instanceId: "instance-1" } as const;

let receivedHandlers: RowEventHandlerGetter<JSONDocument> | undefined;
let receivedStyling: unknown;

function captureTableProps(props: Pick<DataTableProps, "rowEventHandlers" | "rowStyling">) {
	receivedHandlers = props.rowEventHandlers;
	receivedStyling = props.rowStyling;

	return null;
}

const FakeDataTable = captureTableProps as DataTableWidget;

const onClick = vi.fn();
const rowEventHandlers: RowEventHandlerGetter<JSONDocument> = () => ({ onClick });
const rowStyling: RowStyleGetter<JSONDocument> = ({ row }) =>
	row.id === "removed" ? { interactive: false, className: `custom ${SelectedItemsRowClassName.removed}` } : {};

function renderDataTable() {
	const Wrapped = relationshipEngineDataTable(FakeDataTable) as React.ComponentType<DataTableProps>;
	const props = { rowEventHandlers, rowStyling } as unknown as DataTableProps;

	render(
		<Provider store={configureStore()({ activities: {} })}>
			<RelationshipEngineComponentContextProvider
				activityId="activity"
				uiModel={{ content: { relationshipName: "Rel", targetRole: "target" } } as RelationshipUiModel}
				dataHolderDescriptor={SELECTED}
				instanceId="instance-1"
				sourceDocRef="source-doc">
				<Wrapped {...props} />
			</RelationshipEngineComponentContextProvider>
		</Provider>
	);
}

function handlersFor(id: string) {
	return receivedHandlers?.({ row: { id, modelId: "Model" }, rowIndex: 0 });
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.overviewEngine.RelationshipEngineTable", () => {
	beforeEach(() => {
		receivedHandlers = undefined;
		receivedStyling = undefined;
		const noDrafting: never[] = [];
		vi.spyOn(ChangelogSelectors, "draftingDocs").mockReturnValue(() => noDrafting);
		vi.spyOn(ChangelogSelectors, "draftingLinks").mockReturnValue(() => noDrafting);
		vi.spyOn(OverviewEngineSelectors, "modelsState").mockReturnValue(() => undefined as never);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("a row removed but not saved takes no row click; other rows keep theirs", () => {
		renderDataTable();

		expect(handlersFor("removed")).toStrictEqual({});
		expect(handlersFor("persisted")).toStrictEqual({ onClick });
	});

	test("the row styling reaches the DataTable unchanged", () => {
		renderDataTable();

		expect(receivedStyling).toBe(rowStyling);
	});

	test("the same widget is wrapped once, so the table is not remounted", () => {
		expect(relationshipEngineDataTable(FakeDataTable)).toBe(relationshipEngineDataTable(FakeDataTable));
	});

	test("a wrapper is not wrapped again, e.g. by a nested pane", () => {
		const wrapper = relationshipEngineDataTable(FakeDataTable);

		expect(relationshipEngineDataTable(wrapper)).toBe(wrapper);
	});

	test("a customized DataTable widget is wrapped rather than replaced", () => {
		const CustomDataTable = (() => null) as unknown as DataTableWidget;
		const wrapper = relationshipEngineDataTable(CustomDataTable);

		expect(wrapper).not.toBe(CustomDataTable);
		expect(relationshipEngineDataTable(CustomDataTable)).toBe(wrapper);
	});
});
