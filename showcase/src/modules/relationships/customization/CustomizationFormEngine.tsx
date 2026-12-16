// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ReactNode } from "react";
import { useSelector } from "react-redux";

import { css, styled } from "styled-components";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { FormEngineViews, type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import {
	DualPaneNG,
	TableListNG,
	type ComponentMap,
	DefaultComponentMap,
	RelationshipEngineFactories
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import { ChangelogBadgePanel } from "./components/ChangelogBadgePanel.js";
import { useLocationRowStyling } from "./components/LocationRowStyling.js";
import { QuickAddLocationButton } from "./components/QuickAddLocation.js";

const SOURCE_ROLE = "businessPartner";

export namespace CustomizationFormEngine {
	export type Props = FormEngineViews.FormEngineProps;
}

export function CustomizationFormEngine(props: CustomizationFormEngine.Props): ReactNode {
	return <FormEngineViews.FormEngine enableDataTable {...props} formModelMap={CustomizationFormModelMap} />;
}

const CustomizationComponentMap: ComponentMap = {
	...DefaultComponentMap,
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
