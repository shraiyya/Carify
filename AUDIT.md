# Carify audit

Inspected the public repository at commit `0ae70b6`. The authenticated GitHub account can push to the Shraiyya-owned repository. The only remote branch at audit time was `main`.

The visible commit history contains 117 commits by Shreya Pawaskar. The original README credits all five members of Team Captivators. No repository license file was present.

- The historical implementation loads `Datasets/SIH.csv` from a Streamlit script. It calls `read_csv` with `error_bad_lines`, which current pandas versions removed.
- Dependencies are unpinned. The manifest lists `sklearn` rather than the supported package distribution name `scikit-learn`.
- The script trains models during app execution. The quoted holdout accuracy is internal to the historical dataset and does not establish predictive quality for current vehicles.
- The app uses `unsafe_allow_html=True` for an inline style block. Keep review of historical HTML interpolation separate from the new dependency-free app.
- The original README points to MentorHub as the main repository. The modern README links to the original research and preserves the old README separately.
- The bundled dataset has no explicit reuse terms in the repository. No records were imported into the new demo.
- Reviewed the new text and static assets for credential patterns. The application needs no secrets and sends no form data to a server.
