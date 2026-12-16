// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::usage[]

import { useCallback } from "react";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { DualPaneNG, TableListNG } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import type { RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

type OrderRow = { readonly order?: { readonly urgent?: boolean } };

function useHighlightUrgentRows(): RowStyleGetter<JSONDocument> {
	return useCallback<RowStyleGetter<JSONDocument>>(({ row }) => {
		const isUrgent = (row as OrderRow).order?.urgent === true;

		return isUrgent ? { className: "urgent-row", interactive: false } : {};
	}, []);
}

function StyledTableList(props: TableListNG.Props) {
	const rowStyling = useHighlightUrgentRows();

	return <TableListNG {...props} rowStyling={rowStyling} />;
}

function StyledDualPane(props: DualPaneNG.Props) {
	const rowStyling = useHighlightUrgentRows();

	return <DualPaneNG {...props} rowStyling={rowStyling} />;
}
// end::usage[]

// tag::componentMap[]
import {
	DefaultComponentMap,
	RelationshipEngineFactories
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

const customFormModelMap = RelationshipEngineFactories.createFormModelMap({
	componentMap: {
		...DefaultComponentMap,
		TableList: StyledTableList,
		DualPane: StyledDualPane
	}
});
// end::componentMap[]

export { StyledTableList, StyledDualPane, customFormModelMap };
