# Week 8 - Agent Orchestration: Recipe Box

## Part I - Two concurrent worktree tasks

I started from the Recipe Box starter at local baseline commit `c18ebea`. I created two
Git worktrees from that same baseline: `worktree-shopping-list` on branch
`task-shopping-list`, and `worktree-tag-filter` on branch `task-tag-filter`. The agents
worked at the same time on independent tasks.

| Task | Worktree branch | Agent contribution | Commit | Checks in that worktree |
|---|---|---|---|---:|
| Shopping list | `task-shopping-list` | Added the SQLite helper and focused tests. I wired it into `GET /shopping-list?ids=1,2` and added endpoint validation tests during integration. | `244c98a578e5032d7b09826844d58925b9749324` | 7 passed |
| Tag filter | `task-tag-filter` | Added optional case-insensitive `tag` filtering to `GET /recipes` and tests. | `65eaab3c0a92b1b28cd175390df6931f269bed50` | 5 passed |

The shopping-list helper preserves the requested recipe and ingredient order, trims
whitespace, removes duplicate ingredients case-insensitively, and skips missing recipe
IDs. The tag-filter branch changed `main.py` and `test_main.py`; the shopping-list branch
only added its own helper and tests. Keeping those changes in separate worktrees avoided
edit conflicts. I merged each branch into the integration worktree, then connected the
shopping-list helper to the API and checked both features together.

## Part II - Generator-critic loop: ingredient scaling

I used the `generator-critic` worktree for `GET /recipes/{id}/scaled?factor=2`. The
generator added a reusable scaling helper and focused tests; I integrated it into the
FastAPI route after the review loop.

### Generator-critic transcript

**Generator draft - `c1c7ae2aad1133ec16d195639849f0713095df89`:** Added leading-quantity
scaling for strings such as `200 g flour` and left ingredients without a numeric prefix
unchanged. Its first focused suite passed 7 tests.

**Critic, round 1:** Found that `NaN` and infinity passed the positive-factor check, and
that prefix matching could silently truncate malformed ingredient text. Requested finite
factor validation, a full-string match, and regression tests.

**Generator revision 1 - `ca00001ca426a9fa3f7d82bc1dadefffc94eabcd`:** Added finite,
positive factor validation, switched to `fullmatch`, and added tests for `NaN`, infinity,
and trailing text. Its suite passed 11 tests.

**Critic, round 2:** Found one remaining boundary: a finite factor such as `1e308` can
still overflow `200 x factor` to infinity and produce an invalid quantity. Requested a
finite-result check and an overflow regression test.

**Generator revision 2 - `1e0c95da9bee1f4813005cf0ede0e616526b77d5`:** Added the result
check and regression test. The critic then signed off after verifying finite-factor and
finite-result checks, full-string parsing, unchanged unquantified items, and the focused
tests (9 passed).

## Autonomy and supervision

The two concurrent agents could edit and test only their assigned worktree branches; I
reviewed the changes and performed the merges and API integration. The generator could
edit and test the scaling helper in its isolated worktree, while the critic had read-only
review access and could suggest changes but could not edit files. I relayed each critique
to the generator, ran the final combined test suite, and kept the GitHub submission for
approval after review.

## Verification

The final local suite passes **24 tests**. It covers the original recipe endpoints, tag
filtering, shopping-list merging and validation, quantity scaling, invalid factors,
unknown recipe IDs, malformed ingredient text, and numeric overflow. All work was local;
no hosted model calls or paid services were used.

## What I learned

Running independent changes in separate worktrees let both agents make progress without
overwriting each other, but the work still needed a planned integration step. The critic
caught numeric edge cases that ordinary ingredient examples did not expose, and each
round made the scaling behavior safer. Keeping the critic read-only made the feedback
independent while the generator remained responsible for revisions. I learned that agent
orchestration works best when task boundaries, autonomy, tests, and review sign-off are
clear before the agents start.

