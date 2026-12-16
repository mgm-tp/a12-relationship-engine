// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
