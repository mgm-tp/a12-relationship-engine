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
import { RelationshipEngineFactories } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

const customFormModelMap = RelationshipEngineFactories.createFormModelMap({
	componentMap: {
		TableList: StyledTableList,
		DualPane: StyledDualPane
	}
});
// end::componentMap[]

export { StyledTableList, StyledDualPane, customFormModelMap };
