// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useContext } from "react";
import { useSelector } from "react-redux";

import { ViewViews, ModalRegionUiNG } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { ModelSelectors, LINK_FORM_REGION, UiStateSelectors } from "../../store/index.js";

import { DialogRenderer } from "./components/dialog/DialogRenderer.js";
import { withChildActivityReadonly } from "./withChildActivityReadonly.js";

/**
 * @internal
 * Wraps the default Screen with the relationship-engine dialog renderer and the link-form region owned by this activity (see {@link ModelSelectors.isLinkFormRegionOwner}), and renders read-only while a child Activity is open.
 */
export function Screen(props: FormModelMap.FormModelComponentProps<FormModel.Screen>): React.ReactNode {
	const { activityId } = useContext(ViewViews.ActivityContext) ?? {};
	// Direct-initiator match only excludes self-nesting for free, since an activity is never its own initiator.
	const ownsLinkFormRegion = useSelector((state: object) =>
		activityId !== undefined ? ModelSelectors.isLinkFormRegionOwner(activityId)(state) : false
	);
	const hasActiveChildActivity = useSelector((state: object) =>
		activityId !== undefined ? UiStateSelectors.hasActiveChildActivity(activityId)(state) : false
	);
	const screenProps = hasActiveChildActivity ? withChildActivityReadonly(props) : props;

	return (
		<>
			<DefaultFormModelMap.Screen.component {...screenProps} />
			{activityId && <DialogRenderer activityId={activityId} />}
			{ownsLinkFormRegion && <ModalRegionUiNG regionRef={LINK_FORM_REGION} />}
		</>
	);
}
