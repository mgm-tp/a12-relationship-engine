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

import type { ReactNode } from "react";
import { useSelector } from "react-redux";

import { css, styled } from "styled-components";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { FormEngineViews, type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import {
	DualPaneNG,
	TableListNG,
	type ComponentMap,
	RelationshipEngineFactories
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import { ChangelogBadgePanel } from "./components/ChangelogBadgePanel.js";
import { useLocationRowStyling } from "./components/LocationRowStyling.js";
import { QuickAddLocationButton } from "./components/QuickAddLocation.js";

const SOURCE_ROLE = "businessPartner";

/** Form Engine view with a `formModelMap` override, which `CRUDViews.FormEngineWithRelationshipEngineView` does not accept. */
export namespace CustomizationFormEngine {
	export type Props = FormEngineViews.FormEngineProps;
}

export function CustomizationFormEngine(props: CustomizationFormEngine.Props): ReactNode {
	return <FormEngineViews.FormEngine {...props} formModelMap={CustomizationFormModelMap} />;
}

const CustomizationComponentMap: Partial<ComponentMap> = {
	TableList: StyledTableList,
	DualPane: StyledDualPane
};

const CustomizationRelationshipFormModelMap = RelationshipEngineFactories.createFormModelMap({
	componentMap: CustomizationComponentMap
});

const CustomizationFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...CustomizationRelationshipFormModelMap
};

const StyledCustomizationFooter = styled.div.withConfig({ displayName: "StyledCustomizationFooter-sc-" })(
	({ theme }) => {
		const { divider, background } = theme.colors;
		const { spacingSm } = theme.spacing.spacing;
		const { horizWhiteSpacingsm } = theme.spacing.horizontalSpacing;
		const { vertWhiteSpacingsm } = theme.spacing.verticalSpacing;

		return css`
			display: flex;
			flex-direction: column;
			gap: ${spacingSm}px;
			margin-top: ${vertWhiteSpacingsm}px;
			padding: ${spacingSm}px ${horizWhiteSpacingsm}px;
			border: 1px solid ${divider.color};
			border-radius: 6px;
			background: ${background.secondaryBackground};
		`;
	}
);

/**
 * Renders the {@link ChangelogBadgePanel} + {@link QuickAddLocationButton} footer, scoped to the
 * `Location` relationship/target-role pair carried on `uiModel.content`.
 */
function CustomizationFooter({ activityId, uiModel }: TableListNG.Props | DualPaneNG.Props): ReactNode {
	const activity = useSelector(ActivitySelectors.activityById(activityId));
	const sourceDocRef = activity?.descriptor.instance ?? "";
	const { relationshipName, targetRole } = uiModel.content;

	return (
		<StyledCustomizationFooter>
			<ChangelogBadgePanel activityId={activityId} relationshipName={relationshipName} targetRole={targetRole} />
			<QuickAddLocationButton activityId={activityId} sourceDocRef={sourceDocRef} sourceRole={SOURCE_ROLE} />
		</StyledCustomizationFooter>
	);
}

function StyledTableList(props: TableListNG.Props): ReactNode {
	const rowStyling = useLocationRowStyling();

	return (
		<>
			<TableListNG {...props} rowStyling={rowStyling} />
			<CustomizationFooter {...props} />
		</>
	);
}

/** `DualPaneNG` override — covers the non-CDM direct binding and the CDM edit-modal dual pane. */
function StyledDualPane(props: DualPaneNG.Props): ReactNode {
	const rowStyling = useLocationRowStyling();

	return (
		<>
			<DualPaneNG {...props} rowStyling={rowStyling} />
			<CustomizationFooter {...props} />
		</>
	);
}
