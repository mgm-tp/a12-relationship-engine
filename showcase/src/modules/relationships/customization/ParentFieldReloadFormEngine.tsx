// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ReactNode } from "react";
import { useContext } from "react";

import { styled } from "styled-components";

import { ViewViews } from "@com.mgmtp.a12.client/client-core";
import type { FormModel, FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import { FormEngineViews, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import { RelationshipEngineFactories } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import { ReloadCandidatesButton } from "./components/ReloadCandidatesButton.js";

const RELOAD_CELL = "reloadCategories";

/**
 * Form Engine view for the manual-reload example: the placeholder cell becomes a reload button, and
 * no saga reloads the candidates, so the list stays as loaded until the user asks for it.
 */
export namespace ParentFieldReloadFormEngine {
	export type Props = FormEngineViews.FormEngineProps;
}

export function ParentFieldReloadFormEngine(props: ParentFieldReloadFormEngine.Props): ReactNode {
	return <FormEngineViews.FormEngine enableDataTable {...props} formModelMap={ParentFieldReloadFormModelMap} />;
}

function ReloadCellOrText(props: FormModelMap.FormModelComponentProps<FormModel.TextCell>): ReactNode {
	const { activityId } = useContext(ViewViews.ActivityContext) ?? {};

	if (props.modelElement.name !== RELOAD_CELL || !activityId) {
		return <DefaultFormModelMap.TextCell.component {...props} />;
	}

	return (
		<StyledReloadCell>
			<ReloadCandidatesButton activityId={activityId} />
		</StyledReloadCell>
	);
}

const ParentFieldReloadFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipEngineFactories.createFormModelMap(),
	TextCell: { component: ReloadCellOrText }
};

/** Aligns the button with the inputs beside it, which sit below their labels. */
const StyledReloadCell = styled.div`
	display: flex;
	align-items: flex-end;
	height: 100%;
	padding-bottom: 4px;
`;
