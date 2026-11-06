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
	return <FormEngineViews.FormEngine {...props} formModelMap={ParentFieldReloadFormModelMap} />;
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
