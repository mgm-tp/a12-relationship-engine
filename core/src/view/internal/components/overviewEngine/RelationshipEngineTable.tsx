// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { JSONDocument, WidgetMap as OEWidgetMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowEventHandlerGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import { SelectedItemsRowClassName } from "../shared/useSelectedItemsRowStyling.js";

import { useDraftingRowEventHandlers } from "./useDraftingRowEventHandlers.js";

type DataTableWidget = NonNullable<OEWidgetMap["DataTable"]>;
type DataTableProps = React.ComponentProps<DataTableWidget>;

/**
 * Wraps the given `DataTable` widget, so clicks on drafting rows reach the Relationship Engine instead of Overview
 * Engine's row click, and rows removed but not saved take no row click. The rows themselves, drafting rows
 * included, already come from the data the `OverviewEngineNG` wrapper passes on.
 */
function withRelationshipEngineRowClicks(DataTable: DataTableWidget): DataTableWidget {
	return function RelationshipEngineRowClicks(props: DataTableProps): React.ReactNode {
		const draftingRowEventHandlers = useDraftingRowEventHandlers(props.rowEventHandlers);
		const rowEventHandlers = React.useMemo(
			() => withoutRemovedRowClicks(draftingRowEventHandlers, props.rowStyling),
			[draftingRowEventHandlers, props.rowStyling]
		);

		return <DataTable {...props} rowEventHandlers={rowEventHandlers} />;
	};
}

/**
 * Drops the click handlers of rows styled as removed, so a removed document is not opened on a row click. Such a
 * row is non-interactive, which the `DataTable` only shows: it would still pass the click on.
 */
function withoutRemovedRowClicks(
	rowEventHandlers: RowEventHandlerGetter<JSONDocument> | undefined,
	rowStyling: DataTableProps["rowStyling"]
): RowEventHandlerGetter<JSONDocument> | undefined {
	if (!rowEventHandlers || !rowStyling) {
		return rowEventHandlers;
	}

	return function removedRowAwareEventHandlers(params) {
		const className = rowStyling(params).className;
		const removed = className?.split(" ").includes(SelectedItemsRowClassName.removed) ?? false;

		return removed ? {} : rowEventHandlers(params);
	};
}

// One wrapper per wrapped widget: a new component type on every render would remount the table.
const wrappers = new WeakMap<DataTableWidget, DataTableWidget>();
// Wrappers handed out, so a widget map that already holds one (a nested pane) is not wrapped twice.
const wrapped = new WeakSet<DataTableWidget>();

/**
 * Returns the replacement of the given Overview Engine `DataTable` widget, e.g. a customized one from the widget
 * map. Injected into the OE widget map by `OverviewEngineNG`.
 * @internal
 */
export function relationshipEngineDataTable(DataTable: DataTableWidget): DataTableWidget {
	if (wrapped.has(DataTable)) {
		return DataTable;
	}

	let wrapper = wrappers.get(DataTable);

	if (!wrapper) {
		wrapper = withRelationshipEngineRowClicks(DataTable);
		wrappers.set(DataTable, wrapper);
		wrapped.add(wrapper);
	}

	return wrapper;
}
