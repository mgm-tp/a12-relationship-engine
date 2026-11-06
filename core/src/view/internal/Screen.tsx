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
