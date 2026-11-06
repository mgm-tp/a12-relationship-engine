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

import React, { useContext } from "react";

import { ViewViews } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { Enablements, type FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { getRelationshipUiModelRef } from "../../models/index.js";

import { useRelationshipEngineContext } from "./context/RelationshipEngineContext.js";
import { useRelationshipUiModel } from "./shared.js";

/**
 * Renders the relationship UI model's configured component for `DetachedRepeat`/`CustomScreenElement` form elements, returning `undefined` when no UI model resolves so the caller renders its own FE default.
 * @internal
 */
export function useRelationshipUiModelComponent(
	props: FormModelMap.FormModelComponentProps<FormModel.DetachedRepeat | FormModel.CustomScreenElement> &
		FormModelMap.CustomScreenElementProps,
	unknownComponentBorderColor: string
): React.ReactNode | undefined {
	const { modelElement, config, uiId } = props;
	const { activityId } = useContext(ViewViews.ActivityContext) ?? {};
	const uiModelName = React.useMemo(() => getRelationshipUiModelRef(modelElement), [modelElement]);
	const uiModel = useRelationshipUiModel(uiModelName, activityId);
	const DualPaneComponent = useRelationshipEngineContext((ctx) => ctx.componentMap.DualPane);
	const DropDownComponent = useRelationshipEngineContext((ctx) => ctx.componentMap.DropDown);
	const TableListComponent = useRelationshipEngineContext((ctx) => ctx.componentMap.TableList);

	if (!uiModel) {
		return undefined;
	}

	if (Enablements.isHidden({ formModelElement: modelElement, dataContext: [], state: config.renderOptions.state })) {
		return null;
	}

	if (!activityId) {
		return null;
	}

	const readonly = config.renderOptions.state.ui.readonly;

	const component = uiModel.content.component;

	if (component.componentType === "DualPaneSelection") {
		return <DualPaneComponent uiModel={uiModel} activityId={activityId} readonly={readonly} uiId={uiId} />;
	}

	if (component.componentType === "DropDownSelection") {
		return <DropDownComponent uiModel={uiModel} activityId={activityId} readonly={readonly} uiId={uiId} />;
	}

	if (component.componentType === "TableList") {
		return <TableListComponent uiModel={uiModel} activityId={activityId} readonly={readonly} uiId={uiId} />;
	}

	return (
		<div style={{ border: `solid 2px ${unknownComponentBorderColor}`, padding: 6, textAlign: "center" }}>
			Unknown component: <strong>{component.componentType}</strong>
		</div>
	);
}
