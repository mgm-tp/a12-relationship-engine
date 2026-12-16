// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useMemo, useEffect, useContext } from "react";
import { DndProvider } from "react-dnd";
import { useDispatch, useSelector } from "react-redux";

import type { Dispatch } from "redux";
import { ThemeProvider, StyleSheetManager } from "styled-components";

import { ViewViews, DynamicRegionUi, NotificationViews, ApplicationSelectors } from "@com.mgmtp.a12.client/client-core";
import { DirtyHandlingViews } from "@com.mgmtp.a12.client/client-core/dirtyHandling";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import {
	getA11yResource,
	DragAndDropUtils,
	shouldForwardProp,
	A11YLanguageContext,
	type A11yDefinition
} from "@com.mgmtp.a12.widgets/widgets-core";

import { THEMES, useShowcaseContext } from "./context.js";
import { ErrorBoundary } from "./views/ErrorBoundary.js";

interface PageProps {
	initialStoreActions(dispatch: Dispatch): Promise<void>;
}

export function Page({ initialStoreActions }: PageProps): React.ReactNode {
	const { locale } = useContext(LocalizerContext);
	const busyState = useSelector(ApplicationSelectors.busy());
	const theme = useShowcaseContext((context) => context.theme);

	const a11yResource = useMemo<A11yDefinition>(() => {
		const SUPPORTED_LANGUAGES = ["en", "de"];

		return getA11yResource(SUPPORTED_LANGUAGES.includes(locale.language) ? locale.language : "en");
	}, [locale.language]);

	const dispatch = useDispatch();
	useEffect(() => {
		initialStoreActions(dispatch);
	}, [dispatch, initialStoreActions]);

	return (
		<DndProvider backend={DragAndDropUtils.DefaultDndBackend} options={DragAndDropUtils.DefaultDndBackendOptions}>
			<A11YLanguageContext.Provider value={a11yResource}>
				<StyleSheetManager shouldForwardProp={shouldForwardProp}>
					<ThemeProvider theme={THEMES[theme]}>
						<ViewViews.ProgressIndicator global progress={busyState ? "loading" : "none"}>
							<NotificationViews.Frame>
								<ErrorBoundary>
									<DynamicRegionUi />
								</ErrorBoundary>
							</NotificationViews.Frame>
							<DirtyHandlingViews.VetoDialog />
						</ViewViews.ProgressIndicator>
					</ThemeProvider>
				</StyleSheetManager>
			</A11YLanguageContext.Provider>
		</DndProvider>
	);
}
